package com.ammu.parcelservice.service;

import com.ammu.parcelservice.dto.AdminCatalogDto.StaffRequest;
import com.ammu.parcelservice.dto.AdminCatalogDto.StaffResponse;
import com.ammu.parcelservice.entity.AppUser;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.RoleEntity;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.AppUserRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.RoleRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Manages staff accounts, vehicle/area assignments, and performance metrics.
 */
@Service
public class StaffService {

    private final StaffProfileRepository staffRepository;
    private final AppUserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ParcelRepository parcelRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final AuthService authService;
    private final AuditService auditService;

    public StaffService(
            StaffProfileRepository staffRepository,
            AppUserRepository userRepository,
            RoleRepository roleRepository,
            ParcelRepository parcelRepository,
            PaymentTransactionRepository paymentRepository,
            AuthService authService,
            AuditService auditService
    ) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.parcelRepository = parcelRepository;
        this.paymentRepository = paymentRepository;
        this.authService = authService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<StaffResponse> listStaff(boolean includeInactive) {
        List<StaffProfile> profiles = includeInactive
                ? staffRepository.findAllByOrderByNameAsc()
                : staffRepository.findByActiveTrueOrderByNameAsc();

        List<Parcel> allParcels = parcelRepository.findAll();
        List<PaymentTransaction> allPayments = paymentRepository.findAll();

        return profiles.stream()
                .map(sp -> toResponse(sp, allParcels, allPayments))
                .toList();
    }

    @Transactional
    public StaffResponse createStaff(StaffRequest req) {
        if (req == null) {
            throw new BadRequestException("Staff details are required.");
        }
        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Staff full name is required.");
        }
        String username = normalizeBlank(req.username());
        if (username == null) {
            username = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        }
        if (userRepository.findByUsernameIgnoreCase(username).isPresent()) {
            throw new BadRequestException("Username '" + username + "' is already taken.");
        }
        String password = req.password();
        if (password == null || password.length() < 6) {
            throw new BadRequestException("Initial password must be at least 6 characters.");
        }

        String phone = normalizePhone(req.phone());
        if (phone != null && userRepository.findByPhone(phone).isPresent()) {
            throw new BadRequestException("Phone number " + phone + " is already registered.");
        }
        String email = normalizeBlank(req.email());
        if (email != null && userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new BadRequestException("Email '" + email + "' is already registered.");
        }

        RoleEntity staffRole = roleRepository.findByCodeIgnoreCase("STAFF").orElse(null);
        LocalDateTime now = LocalDateTime.now();

        AppUser user = new AppUser();
        user.setUsername(username);
        user.setFullName(name);
        user.setPhone(phone);
        user.setEmail(email);
        user.setPasswordHash(authService.encodePassword(password));
        user.setRole("STAFF");
        user.setRoleId(staffRole != null ? staffRole.getId() : null);
        user.setActive(req.active() == null || req.active());
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        AppUser savedUser = userRepository.save(user);

        StaffProfile sp = new StaffProfile();
        sp.setUserId(savedUser.getId());
        sp.setStaffCode(String.format("STF-%03d", staffRepository.count() + 1));
        sp.setName(name);
        sp.setPhone(phone);
        sp.setVehicleNo(normalizeBlank(req.vehicleNo()));
        sp.setAssignedAreas(normalizeBlank(req.assignedAreas()));
        sp.setActive(savedUser.isActive());
        sp.setCreatedAt(now);
        sp.setUpdatedAt(now);
        StaffProfile savedSp = staffRepository.save(sp);

        auditService.record("STAFF_CREATED", "STAFF", String.valueOf(savedSp.getId()), "Created staff " + name + " (" + username + ")");
        return toResponse(savedSp, parcelRepository.findAll(), paymentRepository.findAll());
    }

    @Transactional
    public StaffResponse updateStaff(Long id, StaffRequest req) {
        if (req == null) {
            throw new BadRequestException("Staff details are required.");
        }
        StaffProfile sp = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found: " + id));
        AppUser user = sp.getUserId() != null ? userRepository.findById(sp.getUserId()).orElse(null) : null;

        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Staff name is required.");
        }

        String phone = req.phone() != null && !req.phone().isBlank() ? normalizePhone(req.phone()) : null;
        if (phone != null && user != null) {
            Optional<AppUser> dup = userRepository.findByPhone(phone);
            if (dup.isPresent() && !dup.get().getId().equals(user.getId())) {
                throw new BadRequestException("Phone number " + phone + " is already in use.");
            }
        }
        String email = normalizeBlank(req.email());
        if (email != null && user != null) {
            Optional<AppUser> dup = userRepository.findByEmailIgnoreCase(email);
            if (dup.isPresent() && !dup.get().getId().equals(user.getId())) {
                throw new BadRequestException("Email '" + email + "' is already in use.");
            }
        }

        LocalDateTime now = LocalDateTime.now();
        sp.setName(name);
        if (phone != null) {
            sp.setPhone(phone);
        }
        sp.setVehicleNo(normalizeBlank(req.vehicleNo()));
        sp.setAssignedAreas(normalizeBlank(req.assignedAreas()));
        if (req.active() != null) {
            sp.setActive(req.active());
        }
        sp.setUpdatedAt(now);
        StaffProfile savedSp = staffRepository.save(sp);

        if (user != null) {
            user.setFullName(name);
            if (phone != null) {
                user.setPhone(phone);
            }
            user.setEmail(email);
            if (req.active() != null) {
                user.setActive(req.active());
            }
            if (req.password() != null && req.password().length() >= 6) {
                user.setPasswordHash(authService.encodePassword(req.password()));
            }
            user.setUpdatedAt(now);
            userRepository.save(user);
        }

        auditService.record("STAFF_UPDATED", "STAFF", String.valueOf(savedSp.getId()), "Updated staff " + name);
        return toResponse(savedSp, parcelRepository.findAll(), paymentRepository.findAll());
    }

    @Transactional
    public StaffResponse toggleStaff(Long id) {
        StaffProfile sp = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found: " + id));
        boolean next = !sp.isActive();
        sp.setActive(next);
        sp.setUpdatedAt(LocalDateTime.now());
        staffRepository.save(sp);

        if (sp.getUserId() != null) {
            userRepository.findById(sp.getUserId()).ifPresent(u -> {
                u.setActive(next);
                u.setUpdatedAt(LocalDateTime.now());
                userRepository.save(u);
            });
        }
        auditService.record("STAFF_TOGGLED", "STAFF", String.valueOf(id), sp.getName() + " active=" + next);
        return toResponse(sp, parcelRepository.findAll(), paymentRepository.findAll());
    }

    private StaffResponse toResponse(StaffProfile sp, List<Parcel> allParcels, List<PaymentTransaction> allPayments) {
        AppUser user = sp.getUserId() != null ? userRepository.findById(sp.getUserId()).orElse(null) : null;
        String staffNameLower = sp.getName().trim().toLowerCase(Locale.ROOT);

        long assigned = 0;
        long delivered = 0;
        for (Parcel p : allParcels) {
            if (p.getDeliveryBoy() != null && p.getDeliveryBoy().trim().toLowerCase(Locale.ROOT).equals(staffNameLower)) {
                assigned++;
                if (p.getStatus() == ParcelStatus.DELIVERED) {
                    delivered++;
                }
            }
        }

        BigDecimal cash = BigDecimal.ZERO;
        BigDecimal upi = BigDecimal.ZERO;
        BigDecimal card = BigDecimal.ZERO;
        BigDecimal other = BigDecimal.ZERO;
        BigDecimal total = BigDecimal.ZERO;
        for (PaymentTransaction tx : allPayments) {
            String st = tx.getPaymentStatus();
            if (!"SUCCESS".equalsIgnoreCase(st) && !"PARTIALLY_REFUNDED".equalsIgnoreCase(st)) {
                continue;
            }
            boolean matchUser = sp.getUserId() != null && sp.getUserId().equals(tx.getCollectedByUserId());
            boolean matchName = tx.getCollectedByName() != null && tx.getCollectedByName().trim().toLowerCase(Locale.ROOT).equals(staffNameLower);
            if (matchUser || matchName) {
                BigDecimal amt = tx.getAmount() != null ? tx.getAmount() : BigDecimal.ZERO;
                BigDecimal refunded = tx.getRefundedAmount() != null ? tx.getRefundedAmount() : BigDecimal.ZERO;
                BigDecimal netAmt = amt.subtract(refunded).max(BigDecimal.ZERO);
                total = total.add(netAmt);
                if (tx.getPaymentMode() == PaymentMode.CASH) {
                    cash = cash.add(netAmt);
                } else if (tx.getPaymentMode() == PaymentMode.UPI) {
                    upi = upi.add(netAmt);
                } else if (tx.getPaymentMode() == PaymentMode.CARD) {
                    card = card.add(netAmt);
                } else {
                    other = other.add(netAmt);
                }
            }
        }

        return new StaffResponse(
                sp.getId(),
                sp.getUserId(),
                user != null ? user.getUsername() : null,
                sp.getStaffCode(),
                sp.getName(),
                sp.getPhone(),
                user != null ? user.getEmail() : null,
                sp.getVehicleNo(),
                sp.getAssignedAreas(),
                sp.isActive(),
                assigned,
                delivered,
                cash,
                upi,
                card,
                other,
                total
        );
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
