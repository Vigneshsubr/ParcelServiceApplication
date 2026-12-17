package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.AuthDto.ChangePasswordRequest;
import com.ammu.parcelservice.dto.AuthDto.ForgotPasswordRequest;
import com.ammu.parcelservice.dto.AuthDto.ForgotPasswordResponse;
import com.ammu.parcelservice.dto.AuthDto.LoginRequest;
import com.ammu.parcelservice.dto.AuthDto.ResetPasswordRequest;
import com.ammu.parcelservice.dto.AuthDto.SignupRequest;
import com.ammu.parcelservice.dto.AuthDto.UpdateProfileRequest;
import com.ammu.parcelservice.entity.AppUser;
import com.ammu.parcelservice.entity.Customer;
import com.ammu.parcelservice.entity.RoleEntity;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.UnauthorizedException;
import com.ammu.parcelservice.repository.AppUserRepository;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.RoleRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Handles password hashing, role seeding, login, signup, password reset, profile updates, and HMAC-signed tokens.
 */
@Service
@Order(1)
public class AuthService implements ApplicationRunner {

    private static final int ITERATIONS = 12000;
    private static final int KEY_LENGTH = 256;
    private static final long TOKEN_TTL_SECONDS = 86400L * 7L;

    private final AppUserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CustomerRepository customerRepository;
    private final StaffProfileRepository staffProfileRepository;
    private final AuditService auditService;
    private final byte[] hmacSecret;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Set<String> revokedTokens = ConcurrentHashMap.newKeySet();

    public AuthService(
            AppUserRepository userRepository,
            RoleRepository roleRepository,
            CustomerRepository customerRepository,
            StaffProfileRepository staffProfileRepository,
            AuditService auditService,
            @Value("${app.auth.secret:bluedrop-parcel-dispatch-2026-secret-key}") String secret
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.customerRepository = customerRepository;
        this.staffProfileRepository = staffProfileRepository;
        this.auditService = auditService;
        this.hmacSecret = secret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        RoleEntity adminRole = seedRole("ADMIN", "Administrator", "Full management access across operations, rates, staff, and reports");
        RoleEntity staffRole = seedRole("STAFF", "Delivery Staff", "Operations booking, assigned deliveries, status transitions, and collections");
        RoleEntity customerRole = seedRole("CUSTOMER", "Customer", "Parcel tracking, self parcel history, receipts, and profile management");

        seedOrEnrichUser("admin", "admin123", "Ammu Admin", "ADMIN", adminRole.getId(), "9000000001", "admin@ammuparcel.in", "Salem Central Hub, Tamil Nadu");
        AppUser ravi = seedOrEnrichUser("staff", "staff123", "Ravi", "STAFF", staffRole.getId(), "9000000002", "staff.ravi@ammuparcel.in", "Ammapet Hub, Salem");
        AppUser suresh = seedOrEnrichUser("suresh", "staff123", "Suresh", "STAFF", staffRole.getId(), "9000000003", "staff.suresh@ammuparcel.in", "Shevapet Hub, Salem");
        AppUser customer = seedOrEnrichUser("customer", "customer123", "Arun Kumar", "CUSTOMER", customerRole.getId(), "9876543210", "arun@ammuparcel.in", "12, Gandhi Street, Ammapet, Salem");

        ensureStaffProfile(ravi, "STF-001", "TN-30-A-1021", "Ammapet, Hasthampatti, Omalur");
        ensureStaffProfile(suresh, "STF-002", "TN-30-B-4410", "Shevapet, Suramangalam, Tharamangalam");
        ensureCustomerProfile(customer, "Ammapet");
    }

    @Transactional(readOnly = true)
    public AuthUserResponse login(LoginRequest req) {
        if (req == null) {
            throw new BadRequestException("Phone/email/username and password are required.");
        }
        String identifier = normalizeBlank(req.username());
        String password = req.password();
        if (identifier == null) {
            throw new BadRequestException("Phone number, email, or username is required.");
        }
        if (password == null || password.isBlank()) {
            throw new BadRequestException("Password is required.");
        }

        AppUser user = userRepository.findByLoginIdentifier(identifier)
                .filter(AppUser::isActive)
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials or inactive account."));

        if (!verifyPassword(password, user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid credentials or password.");
        }

        String requestedRole = normalizeBlank(req.role());
        if (requestedRole != null && !user.getRole().equalsIgnoreCase(requestedRole)) {
            throw new UnauthorizedException(
                    "This account belongs to role '" + user.getRole() + "', not '" + requestedRole.toUpperCase(Locale.ROOT) + "'."
            );
        }

        String token = issueToken(user);
        return buildAuthResponse(user, token);
    }

    @Transactional
    public AuthUserResponse signup(SignupRequest req) {
        if (req == null) {
            throw new BadRequestException("Registration details are required.");
        }
        String fullName = normalizeBlank(req.fullName());
        if (fullName == null) {
            throw new BadRequestException("Full name is required.");
        }
        String phone = normalizePhone(req.phone());
        if (phone == null) {
            throw new BadRequestException("Valid 10-digit phone number is required.");
        }
        String password = req.password();
        if (password == null || password.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters.");
        }

        String email = normalizeBlank(req.email());
        if (email != null && !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new BadRequestException("Please enter a valid email address.");
        }

        String username = normalizeBlank(req.username());
        if (username == null) {
            username = "cust_" + phone;
        }

        if (userRepository.findByPhone(phone).isPresent()) {
            throw new BadRequestException("An account with this phone number already exists.");
        }
        if (email != null && userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new BadRequestException("An account with this email already exists.");
        }
        if (userRepository.findByUsernameIgnoreCase(username).isPresent()) {
            username = "u" + phone.substring(Math.max(0, phone.length() - 6)) + "_" + (secureRandom.nextInt(90) + 10);
        }

        RoleEntity customerRole = roleRepository.findByCodeIgnoreCase("CUSTOMER")
                .orElseGet(() -> seedRole("CUSTOMER", "Customer", "Customer portal"));

        LocalDateTime now = LocalDateTime.now();
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setFullName(fullName);
        user.setPhone(phone);
        user.setEmail(email);
        user.setAddress(normalizeBlank(req.address()));
        user.setPasswordHash(hashPassword(password));
        user.setRole("CUSTOMER");
        user.setRoleId(customerRole.getId());
        user.setActive(true);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);

        AppUser savedUser = userRepository.save(user);

        Customer customer = customerRepository.findByPhone(phone).orElseGet(Customer::new);
        customer.setUserId(savedUser.getId());
        customer.setName(fullName);
        customer.setPhone(phone);
        if (email != null) {
            customer.setEmail(email);
        }
        if (normalizeBlank(req.address()) != null) {
            customer.setAddress(normalizeBlank(req.address()));
        }
        if (normalizeBlank(req.area()) != null) {
            customer.setArea(normalizeBlank(req.area()));
        }
        customer.setActive(true);
        if (customer.getCreatedAt() == null) {
            customer.setCreatedAt(now);
        }
        customer.setUpdatedAt(now);
        customerRepository.save(customer);

        auditService.record("CUSTOMER_SIGNUP", "USER", String.valueOf(savedUser.getId()), "Registered customer " + fullName + " (" + phone + ")");
        String token = issueToken(savedUser);
        return buildAuthResponse(savedUser, token);
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(ForgotPasswordRequest req) {
        if (req == null || normalizeBlank(req.identifier()) == null) {
            throw new BadRequestException("Phone number, email, or username is required.");
        }
        String identifier = normalizeBlank(req.identifier());
        AppUser user = userRepository.findByLoginIdentifier(identifier)
                .filter(AppUser::isActive)
                .orElseThrow(() -> new BadRequestException("No active account found matching '" + identifier + "'."));

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        user.setResetToken(otp);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(15));
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        return new ForgotPasswordResponse(
                "Password reset code generated (valid for 15 minutes).",
                identifier,
                otp
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        if (req == null) {
            throw new BadRequestException("Reset details are required.");
        }
        String identifier = normalizeBlank(req.identifier());
        String token = normalizeBlank(req.resetToken());
        String newPassword = req.newPassword();

        if (identifier == null || token == null) {
            throw new BadRequestException("Account identifier and reset code are required.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new BadRequestException("New password must be at least 6 characters.");
        }

        AppUser user = userRepository.findByLoginIdentifier(identifier)
                .filter(AppUser::isActive)
                .orElseThrow(() -> new BadRequestException("No active account found matching '" + identifier + "'."));

        if (user.getResetToken() == null || !user.getResetToken().equals(token)) {
            throw new BadRequestException("Invalid password reset code.");
        }
        if (user.getResetTokenExpiry() == null || LocalDateTime.now().isAfter(user.getResetTokenExpiry())) {
            throw new BadRequestException("Password reset code has expired. Please request a new code.");
        }

        user.setPasswordHash(hashPassword(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        auditService.record("PASSWORD_RESET", "USER", String.valueOf(user.getId()), "Password reset for " + user.getUsername());
    }

    @Transactional
    public void changePassword(ChangePasswordRequest req) {
        AuthUserResponse current = AuthContextHolder.get();
        if (current == null || current.id() == null) {
            throw new UnauthorizedException("Authentication required.");
        }
        if (req == null || req.currentPassword() == null || req.currentPassword().isBlank()) {
            throw new BadRequestException("Current password is required.");
        }
        if (req.newPassword() == null || req.newPassword().length() < 6) {
            throw new BadRequestException("New password must be at least 6 characters.");
        }

        AppUser user = userRepository.findById(current.id())
                .orElseThrow(() -> new UnauthorizedException("Account no longer exists."));
        if (!verifyPassword(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }

        user.setPasswordHash(hashPassword(req.newPassword()));
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        auditService.record("PASSWORD_CHANGED", "USER", String.valueOf(user.getId()), "Password changed by user " + user.getUsername());
    }

    @Transactional
    public AuthUserResponse updateProfile(UpdateProfileRequest req, String bearerToken) {
        AuthUserResponse current = AuthContextHolder.get();
        if (current == null || current.id() == null) {
            throw new UnauthorizedException("Authentication required.");
        }
        if (req == null) {
            throw new BadRequestException("Profile payload is required.");
        }

        AppUser user = userRepository.findById(current.id())
                .orElseThrow(() -> new UnauthorizedException("User account not found."));

        String fullName = normalizeBlank(req.fullName());
        if (fullName == null) {
            throw new BadRequestException("Full name is required.");
        }

        String phone = req.phone() != null && !req.phone().isBlank() ? normalizePhone(req.phone()) : null;
        if (req.phone() != null && !req.phone().isBlank() && phone == null) {
            throw new BadRequestException("Phone number must be 10 digits.");
        }
        if (phone != null) {
            Optional<AppUser> dupPhone = userRepository.findByPhone(phone);
            if (dupPhone.isPresent() && !dupPhone.get().getId().equals(user.getId())) {
                throw new BadRequestException("Another account already uses this phone number.");
            }
        }

        String email = normalizeBlank(req.email());
        if (email != null) {
            if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
                throw new BadRequestException("Please provide a valid email address.");
            }
            Optional<AppUser> dupEmail = userRepository.findByEmailIgnoreCase(email);
            if (dupEmail.isPresent() && !dupEmail.get().getId().equals(user.getId())) {
                throw new BadRequestException("Another account already uses this email address.");
            }
        }

        user.setFullName(fullName);
        if (phone != null) {
            user.setPhone(phone);
        }
        user.setEmail(email);
        user.setAddress(normalizeBlank(req.address()));
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        if ("CUSTOMER".equalsIgnoreCase(user.getRole())) {
            Customer cust = customerRepository.findByUserId(user.getId()).orElseGet(Customer::new);
            cust.setUserId(user.getId());
            cust.setName(user.getFullName());
            if (user.getPhone() != null) {
                cust.setPhone(user.getPhone());
            }
            cust.setEmail(user.getEmail());
            cust.setAddress(user.getAddress());
            if (cust.getCreatedAt() == null) {
                cust.setCreatedAt(LocalDateTime.now());
            }
            cust.setUpdatedAt(LocalDateTime.now());
            customerRepository.save(cust);
        } else if ("STAFF".equalsIgnoreCase(user.getRole())) {
            staffProfileRepository.findByUserId(user.getId()).ifPresent(sp -> {
                sp.setName(user.getFullName());
                if (user.getPhone() != null) {
                    sp.setPhone(user.getPhone());
                }
                if (normalizeBlank(req.vehicleNo()) != null) {
                    sp.setVehicleNo(normalizeBlank(req.vehicleNo()));
                }
                sp.setUpdatedAt(LocalDateTime.now());
                staffProfileRepository.save(sp);
            });
        }

        return buildAuthResponse(user, bearerToken);
    }

    @Transactional(readOnly = true)
    public AuthUserResponse validateToken(String token) {
        if (token == null || token.isBlank() || revokedTokens.contains(token)) {
            throw new UnauthorizedException("Authentication required. Please log in.");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        String expectedSig = sign(parts[0]);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[1].getBytes(StandardCharsets.UTF_8)
        )) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        String[] fields = payload.split("\\|", 4);
        if (fields.length < 4) {
            throw new UnauthorizedException("Malformed authentication token.");
        }

        long expEpoch = Long.parseLong(fields[3]);
        if (Instant.now().getEpochSecond() > expEpoch) {
            throw new UnauthorizedException("Session expired. Please log in again.");
        }

        AppUser user = userRepository.findByUsernameIgnoreCase(fields[0])
                .filter(AppUser::isActive)
                .orElseThrow(() -> new UnauthorizedException("Account is disabled or not found."));

        return buildAuthResponse(user, token);
    }

    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            revokedTokens.add(token);
        }
    }

    public String encodePassword(String rawPassword) {
        return hashPassword(rawPassword);
    }

    private AuthUserResponse buildAuthResponse(AppUser user, String token) {
        Long customerId = customerRepository.findByUserId(user.getId())
                .or(() -> user.getPhone() != null ? customerRepository.findByPhone(user.getPhone()) : Optional.empty())
                .map(Customer::getId)
                .orElse(null);

        StaffProfile sp = "STAFF".equalsIgnoreCase(user.getRole())
                ? staffProfileRepository.findByUserId(user.getId()).orElse(null)
                : null;

        return new AuthUserResponse(
                token,
                user.getUsername(),
                user.getFullName(),
                user.getRole(),
                user.getId(),
                user.getPhone(),
                user.getEmail(),
                user.getAddress(),
                customerId,
                sp != null ? sp.getId() : null,
                sp != null ? sp.getVehicleNo() : null
        );
    }

    private RoleEntity seedRole(String code, String name, String desc) {
        return roleRepository.findByCodeIgnoreCase(code).orElseGet(() -> {
            RoleEntity r = new RoleEntity();
            r.setCode(code);
            r.setName(name);
            r.setDescription(desc);
            return roleRepository.save(r);
        });
    }

    private AppUser seedOrEnrichUser(
            String username,
            String rawPassword,
            String fullName,
            String role,
            Long roleId,
            String phone,
            String email,
            String address
    ) {
        LocalDateTime now = LocalDateTime.now();
        Optional<AppUser> existingOpt = userRepository.findByUsernameIgnoreCase(username);
        if (existingOpt.isPresent()) {
            AppUser existing = existingOpt.get();
            boolean dirty = false;
            if (existing.getRoleId() == null) {
                existing.setRoleId(roleId);
                dirty = true;
            }
            if (existing.getPhone() == null && phone != null && userRepository.findByPhone(phone).isEmpty()) {
                existing.setPhone(phone);
                dirty = true;
            }
            if (existing.getEmail() == null && email != null && userRepository.findByEmailIgnoreCase(email).isEmpty()) {
                existing.setEmail(email);
                dirty = true;
            }
            if (existing.getAddress() == null && address != null) {
                existing.setAddress(address);
                dirty = true;
            }
            if ("staff".equals(username) && "Delivery Staff".equals(existing.getFullName())) {
                existing.setFullName(fullName);
                dirty = true;
            }
            if (existing.getCreatedAt() == null) {
                existing.setCreatedAt(now);
                dirty = true;
            }
            if (dirty) {
                existing.setUpdatedAt(now);
                return userRepository.save(existing);
            }
            return existing;
        }

        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(hashPassword(rawPassword));
        user.setFullName(fullName);
        user.setRole(role);
        user.setRoleId(roleId);
        if (userRepository.findByPhone(phone).isEmpty()) {
            user.setPhone(phone);
        }
        if (userRepository.findByEmailIgnoreCase(email).isEmpty()) {
            user.setEmail(email);
        }
        user.setAddress(address);
        user.setActive(true);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        return userRepository.save(user);
    }

    private void ensureStaffProfile(AppUser user, String code, String vehicleNo, String assignedAreas) {
        if (user == null) {
            return;
        }
        if (staffProfileRepository.findByUserId(user.getId()).isPresent()) {
            return;
        }
        StaffProfile sp = new StaffProfile();
        sp.setUserId(user.getId());
        sp.setStaffCode(code);
        sp.setName(user.getFullName());
        sp.setPhone(user.getPhone());
        sp.setVehicleNo(vehicleNo);
        sp.setAssignedAreas(assignedAreas);
        sp.setActive(user.isActive());
        sp.setCreatedAt(LocalDateTime.now());
        sp.setUpdatedAt(LocalDateTime.now());
        staffProfileRepository.save(sp);
    }

    private void ensureCustomerProfile(AppUser user, String area) {
        if (user == null) {
            return;
        }
        Optional<Customer> byUser = customerRepository.findByUserId(user.getId());
        if (byUser.isPresent()) {
            return;
        }
        Customer cust = user.getPhone() != null
                ? customerRepository.findByPhone(user.getPhone()).orElseGet(Customer::new)
                : new Customer();
        cust.setUserId(user.getId());
        cust.setName(user.getFullName());
        cust.setPhone(user.getPhone());
        cust.setEmail(user.getEmail());
        cust.setAddress(user.getAddress());
        cust.setArea(area);
        cust.setActive(true);
        if (cust.getCreatedAt() == null) {
            cust.setCreatedAt(LocalDateTime.now());
        }
        cust.setUpdatedAt(LocalDateTime.now());
        customerRepository.save(cust);
    }

    private String issueToken(AppUser user) {
        long exp = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String safeName = user.getFullName().replace("|", " ");
        String payload = user.getUsername() + "|" + safeName + "|" + user.getRole() + "|" + exp;
        String encoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return encoded + "." + sign(encoded);
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(hmacSecret, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Token signing failed.", ex);
        }
    }

    private String hashPassword(String password) {
        byte[] salt = new byte[16];
        secureRandom.nextBytes(salt);
        byte[] hash = pbkdf2(password, salt);
        Base64.Encoder enc = Base64.getEncoder();
        return enc.encodeToString(salt) + ":" + enc.encodeToString(hash);
    }

    private boolean verifyPassword(String password, String stored) {
        if (stored == null || !stored.contains(":")) {
            return false;
        }
        String[] parts = stored.split(":", 2);
        byte[] salt = Base64.getDecoder().decode(parts[0]);
        byte[] expected = Base64.getDecoder().decode(parts[1]);
        byte[] actual = pbkdf2(password, salt);
        return MessageDigest.isEqual(expected, actual);
    }

    private static byte[] pbkdf2(String password, byte[] salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH);
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return skf.generateSecret(spec).getEncoded();
        } catch (Exception ex) {
            throw new IllegalStateException("Password hashing failed.", ex);
        }
    }

    private static String normalizePhone(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String digits = raw.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        return digits.matches("^\\d{10}$") ? digits : null;
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
