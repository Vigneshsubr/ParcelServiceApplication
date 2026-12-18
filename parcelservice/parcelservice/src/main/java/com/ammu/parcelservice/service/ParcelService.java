package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AssignDeliveryRequest;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.CreateParcelRequest;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.CancelParcelRequest;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.PagedParcelsResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.ParcelDetailResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.PaymentTransactionResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.StatusHistoryResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.UpdateParcelRequest;
import com.ammu.parcelservice.dto.UpdatePhoneRequest;
import com.ammu.parcelservice.dto.UpdateStatusRequest;
import com.ammu.parcelservice.entity.AreaRate;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.CompanySettings;
import com.ammu.parcelservice.entity.Customer;
import com.ammu.parcelservice.entity.DailyStaffAssignment;
import com.ammu.parcelservice.entity.DeliveryArea;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelAssignment;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.ParcelStatusHistory;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.ReceiptRecord;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ForbiddenException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.AreaRateRepository;
import com.ammu.parcelservice.repository.CompanySettingsRepository;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.DailyStaffAssignmentRepository;
import com.ammu.parcelservice.repository.DeliveryAreaRepository;
import com.ammu.parcelservice.repository.ParcelAssignmentRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ParcelStatusHistoryRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.ReceiptRecordRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Business logic and validation for parcel booking, pricing, photo uploads, assignment,
 * multi-step status tracking, editing, cancellation, and customer access scoping.
 */
@Service
public class ParcelService {

    private static final Set<String> ALLOWED_IMAGE_EXT = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private static final DateTimeFormatter TRACK_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final ParcelRepository parcelRepository;
    private final DeliveryAreaRepository areaRepository;
    private final AreaRateRepository rateRepository;
    private final CustomerRepository customerRepository;
    private final StaffProfileRepository staffRepository;
    private final ParcelStatusHistoryRepository historyRepository;
    private final ParcelAssignmentRepository assignmentRepository;
    private final DailyStaffAssignmentRepository dailyAssignmentRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final ReceiptRecordRepository receiptRepository;
    private final CompanySettingsRepository settingsRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final Path uploadRoot;

    public ParcelService(
            ParcelRepository parcelRepository,
            DeliveryAreaRepository areaRepository,
            AreaRateRepository rateRepository,
            CustomerRepository customerRepository,
            StaffProfileRepository staffRepository,
            ParcelStatusHistoryRepository historyRepository,
            ParcelAssignmentRepository assignmentRepository,
            DailyStaffAssignmentRepository dailyAssignmentRepository,
            PaymentTransactionRepository paymentRepository,
            ReceiptRecordRepository receiptRepository,
            CompanySettingsRepository settingsRepository,
            NotificationService notificationService,
            AuditService auditService,
            @Value("${app.upload.dir:uploads}") String uploadDir
    ) {
        this.parcelRepository = parcelRepository;
        this.areaRepository = areaRepository;
        this.rateRepository = rateRepository;
        this.customerRepository = customerRepository;
        this.staffRepository = staffRepository;
        this.historyRepository = historyRepository;
        this.assignmentRepository = assignmentRepository;
        this.dailyAssignmentRepository = dailyAssignmentRepository;
        this.paymentRepository = paymentRepository;
        this.receiptRepository = receiptRepository;
        this.settingsRepository = settingsRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<ParcelResponse> listParcels(
            ParcelStatus status,
            String area,
            String deliveryBoy,
            LocalDate date,
            LocalDate fromDate,
            LocalDate toDate,
            PaymentType paymentType,
            String search,
            boolean assignedToMe
    ) {
        AuthUserResponse actor = AuthContextHolder.get();
        String effectiveDeliveryBoy = normalizeBlank(deliveryBoy);
        boolean isStaffUser = actor != null && "STAFF".equalsIgnoreCase(actor.role());
        String myStaffName = isStaffUser ? resolveStaffName(actor) : null;

        LocalDate effFrom = fromDate != null ? fromDate : date;
        LocalDate effTo = toDate != null ? toDate : date;
        String q = normalizeBlank(search);
        String qLower = q != null ? q.toLowerCase(Locale.ROOT) : null;
        String areaLower = normalizeBlank(area) != null ? normalizeBlank(area).toLowerCase(Locale.ROOT) : null;
        String boyLower = effectiveDeliveryBoy != null ? effectiveDeliveryBoy.toLowerCase(Locale.ROOT) : null;

        List<Parcel> base = (actor != null && "CUSTOMER".equalsIgnoreCase(actor.role()))
                ? parcelRepository.findForCustomerScope(
                        actor.customerId() != null ? actor.customerId() : -1L,
                        normalizeDigits(actor.phone()),
                        actor.id() != null ? actor.id() : -1L)
                : parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc();

        Set<String> seenParcelNos = new java.util.LinkedHashSet<>();
        return base.stream()
                .filter(p -> p.getParcelNo() != null && seenParcelNos.add(p.getParcelNo()))
                .filter(p -> !assignedToMe || !isStaffUser || isAssignedToCurrentStaff(p, actor, myStaffName))
                .filter(p -> status == null || p.getStatus() == status)
                .filter(p -> paymentType == null || p.getPaymentType() == paymentType)
                .filter(p -> areaLower == null || (p.getArea() != null && p.getArea().toLowerCase(Locale.ROOT).contains(areaLower)))
                .filter(p -> boyLower == null || (p.getDeliveryBoy() != null && p.getDeliveryBoy().toLowerCase(Locale.ROOT).contains(boyLower)))
                .filter(p -> {
                    LocalDate booked = p.getBookedDate() != null ? p.getBookedDate().toLocalDate() : null;
                    if (effFrom != null && (booked == null || booked.isBefore(effFrom))) return false;
                    if (effTo != null && (booked == null || booked.isAfter(effTo))) return false;
                    return true;
                })
                .filter(p -> qLower == null || matchesSearch(p, qLower))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedParcelsResponse listParcelsPaged(
            ParcelStatus status,
            String area,
            String deliveryBoy,
            LocalDate date,
            LocalDate fromDate,
            LocalDate toDate,
            PaymentType paymentType,
            String search,
            boolean assignedToMe,
            int page,
            int size
    ) {
        List<ParcelResponse> all = listParcels(status, area, deliveryBoy, date, fromDate, toDate, paymentType, search, assignedToMe);
        int safeSize = Math.max(1, Math.min(size, 100));
        int safePage = Math.max(0, page);
        int fromIdx = safePage * safeSize;
        List<ParcelResponse> slice = fromIdx >= all.size()
                ? List.of()
                : all.subList(fromIdx, Math.min(fromIdx + safeSize, all.size()));
        int totalPages = all.isEmpty() ? 1 : (int) Math.ceil((double) all.size() / safeSize);
        return new PagedParcelsResponse(slice, safePage, safeSize, all.size(), totalPages);
    }

    @Transactional(readOnly = true)
    public ParcelResponse getParcel(String parcelNoOrTracking) {
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        enforceCustomerOwnership(parcel);
        return toResponse(parcel);
    }

    @Transactional(readOnly = true)
    public ParcelDetailResponse getParcelDetails(String parcelNoOrTracking) {
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        enforceCustomerOwnership(parcel);
        return buildDetailResponse(parcel, true);
    }

    @Transactional(readOnly = true)
    public ParcelDetailResponse trackParcel(String code) {
        Parcel parcel = findParcelOrThrow(code);
        boolean includePayments = !AuthContextHolder.isCustomer() || isOwnedByCurrentCustomer(parcel);
        return buildDetailResponse(parcel, includePayments);
    }

    @Transactional
    public synchronized ParcelResponse createParcel(CreateParcelRequest req) {
        if (req == null) {
            throw new BadRequestException("Parcel booking payload is required.");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        String shopName = requireText(req.shopName(), "shopName or sender name is required.");
        String receiverAddr = requireText(req.receiverAddr(), "receiverAddr is required.");
        String areaText = normalizeBlank(req.area());
        String broughtBy = normalizeBlank(req.broughtBy());
        String senderPhone = normalizeBlank(req.senderPhone());

        if (senderPhone == null && actor != null && "CUSTOMER".equalsIgnoreCase(actor.role())) {
            senderPhone = actor.phone();
        }
        if (senderPhone != null && !senderPhone.matches("^[0-9+\\-\\s]{7,20}$")) {
            throw new BadRequestException("senderPhone must be 7 to 20 digits/characters.");
        }

        DeliveryArea deliveryArea = null;
        if (req.areaId() != null) {
            deliveryArea = areaRepository.findById(req.areaId())
                    .orElseThrow(() -> new BadRequestException("Selected delivery area does not exist."));
            if (!deliveryArea.isActive()) {
                throw new BadRequestException("Selected delivery area '" + deliveryArea.getName() + "' is currently disabled.");
            }
            areaText = deliveryArea.getName();
        } else if (areaText != null) {
            deliveryArea = areaRepository.findByNameIgnoreCase(areaText).orElse(null);
            if (deliveryArea != null && !deliveryArea.isActive()) {
                throw new BadRequestException("Delivery area '" + deliveryArea.getName() + "' is currently disabled.");
            }
        }

        if (areaText == null) {
            throw new BadRequestException("area is required.");
        }

        int boxCount = req.boxCount() != null ? req.boxCount() : 1;
        if (boxCount < 1) {
            throw new BadRequestException("boxCount must be at least 1.");
        }

        BigDecimal configuredPricePerBox = null;
        if (deliveryArea != null) {
            configuredPricePerBox = rateRepository
                    .findFirstByAreaIdAndActiveTrueOrderByEffectiveFromDescIdDesc(deliveryArea.getId())
                    .map(AreaRate::getPricePerBox)
                    .orElse(null);
        }

        BigDecimal amount = req.amount();
        BigDecimal unitPricePerBox;
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            if (configuredPricePerBox == null) {
                throw new BadRequestException("No active price per box configured for area '" + areaText + "'. Enter amount or configure area rate.");
            }
            unitPricePerBox = configuredPricePerBox;
            amount = configuredPricePerBox.multiply(BigDecimal.valueOf(boxCount));
        } else {
            unitPricePerBox = configuredPricePerBox != null
                    ? configuredPricePerBox
                    : amount.divide(BigDecimal.valueOf(boxCount), 2, RoundingMode.HALF_UP);
        }

        PaymentType paymentType = req.paymentType();
        if (paymentType == null) {
            throw new BadRequestException("paymentType is required (PAID, TOPAY, or ACCOUNT).");
        }

        PaymentMode paymentMode = req.paymentMode();
        if (paymentType == PaymentType.PAID && paymentMode == null) {
            throw new BadRequestException("PAID parcels require paymentMode (CASH, UPI, CARD, BANK_TRANSFER, OTHER) at booking.");
        }
        if (paymentType == PaymentType.ACCOUNT && paymentMode != null) {
            throw new BadRequestException("ACCOUNT parcels stay in shop pending and cannot have paymentMode at booking.");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        String parcelNo = generateNextParcelNo();
        String trackingNo = generateTrackingNumber(now, parcelNo);

        Long resolvedCustomerId = resolveOrCreateCustomer(req.customerId(), shopName, senderPhone, receiverAddr, areaText, actor, now);

        LocalDate schedDate = now.toLocalDate();
        DailyStaffAssignment activeDateAssign = dailyAssignmentRepository
                .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(schedDate)
                .orElse(null);

        Parcel parcel = new Parcel();
        parcel.setParcelNo(parcelNo);
        parcel.setTrackingNumber(trackingNo);
        parcel.setShopName(shopName);
        parcel.setDeliveryShop(normalizeBlank(req.deliveryShop()));
        parcel.setBroughtBy(broughtBy != null ? broughtBy : "Shop");
        parcel.setBookedByName(actor != null && normalizeBlank(actor.fullName()) != null
                ? actor.fullName().trim()
                : (broughtBy != null ? broughtBy : "System"));
        parcel.setSenderPhone(normalizeDigits(senderPhone));
        parcel.setReceiverAddr(receiverAddr);
        parcel.setArea(areaText);
        parcel.setAreaId(deliveryArea != null ? deliveryArea.getId() : null);
        parcel.setCustomerId(resolvedCustomerId);
        parcel.setCreatedByUserId(actor != null ? actor.id() : null);
        parcel.setBoxCount(boxCount);
        parcel.setUnitPricePerBox(unitPricePerBox);
        parcel.setAmount(amount);
        parcel.setPaidAmount(paymentType == PaymentType.PAID ? amount : BigDecimal.ZERO);
        parcel.setCollectionStatus(paymentType == PaymentType.PAID ? CollectionStatus.FULLY_COLLECTED : CollectionStatus.NOT_COLLECTED);
        parcel.setPaymentType(paymentType);
        parcel.setPaymentMode(paymentMode);
        parcel.setStatus(ParcelStatus.BOOKED);
        parcel.setDeliveryBoy(activeDateAssign != null ? activeDateAssign.getStaffName() : null);
        parcel.setAssignedStaffUserId(activeDateAssign != null ? activeDateAssign.getStaffUserId() : null);
        parcel.setRescheduleCount(0);
        parcel.setBookedDate(now);
        parcel.setScheduledDeliveryDate(schedDate);
        parcel.setDeliveredDate(null);
        parcel.setUpdatedAt(now);

        Parcel saved = parcelRepository.save(parcel);

        if (activeDateAssign != null) {
            ParcelAssignment pa = new ParcelAssignment();
            pa.setParcelNo(saved.getParcelNo());
            pa.setDeliveryBoy(activeDateAssign.getStaffName());
            pa.setStaffUserId(activeDateAssign.getStaffUserId());
            pa.setAssignedBy(activeDateAssign.getAssignedByName() != null ? activeDateAssign.getAssignedByName() : "Daily Assignment");
            pa.setActive(true);
            pa.setAssignedAt(now);
            assignmentRepository.save(pa);
        }

        appendStatusHistory(saved.getParcelNo(), ParcelStatus.BOOKED, "Parcel booked (" + boxCount + " boxes)", areaText, actor);
        ReceiptRecord receipt = ensureReceiptRecord(saved, actor);

        if (paymentType == PaymentType.PAID) {
            String bookIdem = "BOOK-" + saved.getParcelNo();
            if (paymentRepository.findByIdempotencyKey(bookIdem).isEmpty()) {
                PaymentTransaction tx = new PaymentTransaction();
                tx.setPaymentRef("PAY-" + saved.getParcelNo() + "-1");
                tx.setParcelNo(saved.getParcelNo());
                tx.setAmount(amount);
                tx.setRefundedAmount(BigDecimal.ZERO);
                tx.setPaymentMode(paymentMode);
                tx.setPaymentStatus("SUCCESS");
                tx.setIdempotencyKey(bookIdem);
                tx.setCollectedByUserId(actor != null ? actor.id() : null);
                tx.setCollectedByName(actor != null ? actor.fullName() : "Booking Desk");
                tx.setNotes("Collected at booking");
                tx.setCollectedAt(now);
                paymentRepository.save(tx);
            }
        }

        auditService.record("PARCEL_BOOKED", "PARCEL", saved.getParcelNo(),
                "Booked " + saved.getParcelNo() + " (" + trackingNo + ") to " + areaText + " Rs." + amount,
                null,
                "status=BOOKED, amount=" + amount + ", paymentType=" + paymentType);
        notificationService.notifyRole("ADMIN", saved.getParcelNo(), "New Parcel Booked",
                saved.getParcelNo() + " for " + areaText + " (" + boxCount + " boxes, Rs." + amount + ")", "BOOKING");
        notifyParcelCustomer(saved, "Parcel Booked", "Your parcel " + saved.getParcelNo() + " (" + trackingNo + ") has been booked.");

        return ParcelResponse.from(saved, receipt.getReceiptNumber());
    }

    @Transactional
    public ParcelResponse updateParcel(String parcelNoOrTracking, UpdateParcelRequest req) {
        if (req == null) {
            throw new BadRequestException("Parcel update details are required.");
        }
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() == ParcelStatus.DELIVERED || parcel.getStatus() == ParcelStatus.CANCELLED) {
            throw new BadRequestException("Cannot edit parcel " + parcel.getParcelNo() + " in status " + parcel.getStatus() + ".");
        }

        if (normalizeBlank(req.shopName()) != null) parcel.setShopName(normalizeBlank(req.shopName()));
        if (req.deliveryShop() != null) parcel.setDeliveryShop(normalizeBlank(req.deliveryShop()));
        if (normalizeBlank(req.broughtBy()) != null) parcel.setBroughtBy(normalizeBlank(req.broughtBy()));
        if (req.senderPhone() != null) parcel.setSenderPhone(normalizeDigits(req.senderPhone()));
        if (normalizeBlank(req.receiverAddr()) != null) parcel.setReceiverAddr(normalizeBlank(req.receiverAddr()));
        if (normalizeBlank(req.area()) != null) {
            parcel.setArea(normalizeBlank(req.area()));
            areaRepository.findByNameIgnoreCase(parcel.getArea()).ifPresent(da -> parcel.setAreaId(da.getId()));
        }
        if (req.boxCount() != null && req.boxCount() > 0) parcel.setBoxCount(req.boxCount());
        if (req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) > 0) parcel.setAmount(req.amount());
        if (req.paymentType() != null) parcel.setPaymentType(req.paymentType());
        if (req.paymentMode() != null) parcel.setPaymentMode(req.paymentMode());
        if (req.deliveryBoy() != null) parcel.setDeliveryBoy(normalizeBlank(req.deliveryBoy()));
        parcel.setUpdatedAt(LocalDateTime.now());

        Parcel saved = parcelRepository.save(parcel);
        auditService.record("PARCEL_UPDATED", "PARCEL", saved.getParcelNo(), "Edited booking details for " + saved.getParcelNo());
        return toResponse(saved);
    }

    @Transactional
    public ParcelResponse cancelParcel(String parcelNoOrTracking, CancelParcelRequest req) {
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() == ParcelStatus.DELIVERED || parcel.getStatus() == ParcelStatus.CANCELLED) {
            throw new BadRequestException("Cannot cancel parcel " + parcel.getParcelNo() + " with status " + parcel.getStatus() + ".");
        }
        String reason = req != null ? normalizeBlank(req.reason()) : null;
        if (reason == null) {
            throw new BadRequestException("Cancellation reason is required.");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now();
        parcel.setStatus(ParcelStatus.CANCELLED);
        parcel.setCancelledReason(reason);
        parcel.setCancelledAt(now);
        parcel.setCancelledBy(actor != null ? actor.fullName() : "Admin");
        parcel.setUpdatedAt(now);

        String prevStatus = parcel.getStatus().name();
        Parcel saved = parcelRepository.save(parcel);
        appendStatusHistory(saved.getParcelNo(), ParcelStatus.CANCELLED, "Cancelled: " + reason, saved.getArea(), actor);
        auditService.record("PARCEL_CANCELLED", "PARCEL", saved.getParcelNo(), "Cancelled " + saved.getParcelNo() + ": " + reason,
                "status=" + prevStatus, "status=CANCELLED, reason=" + reason);
        notifyParcelCustomer(saved, "Parcel Cancelled", "Parcel " + saved.getParcelNo() + " was cancelled: " + reason);
        return toResponse(saved);
    }

    @Transactional
    public ParcelResponse uploadPhoto(String parcelNoOrTracking, MultipartFile file) {
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Photo file is required and cannot be empty.");
        }

        String ext = extractImageExtension(file);
        String filename = parcel.getParcelNo() + "_" + UUID.randomUUID().toString().substring(0, 8) + "." + ext;

        try {
            Files.createDirectories(uploadRoot);
            Path target = uploadRoot.resolve(filename).normalize();
            if (!target.startsWith(uploadRoot)) {
                throw new BadRequestException("Invalid upload path.");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded photo: " + ex.getMessage(), ex);
        }

        parcel.setPhotoUrl("/uploads/" + filename);
        parcel.setUpdatedAt(LocalDateTime.now());
        return toResponse(parcelRepository.save(parcel));
    }

    @Transactional
    public ParcelResponse assignDeliveryBoy(String parcelNoOrTracking, AssignDeliveryRequest req) {
        if (req == null) {
            throw new BadRequestException("Request body is required.");
        }
        String deliveryBoy = requireText(req.deliveryBoy(), "deliveryBoy is required.");

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() == ParcelStatus.DELIVERED || parcel.getStatus() == ParcelStatus.RETURNED || parcel.getStatus() == ParcelStatus.CANCELLED) {
            throw new BadRequestException("Cannot assign delivery boy after parcel is " + parcel.getStatus() + ".");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now();
        StaffProfile matchedStaff = staffRepository.findByNameIgnoreCase(deliveryBoy).orElse(null);
        String prevBoy = parcel.getDeliveryBoy();
        parcel.setDeliveryBoy(deliveryBoy);
        parcel.setAssignedStaffUserId(matchedStaff != null ? matchedStaff.getUserId() : null);
        parcel.setUpdatedAt(now);
        Parcel saved = parcelRepository.save(parcel);

        for (ParcelAssignment prev : assignmentRepository.findByParcelNoOrderByAssignedAtDescIdDesc(saved.getParcelNo())) {
            if (prev.isActive()) {
                prev.setActive(false);
                assignmentRepository.save(prev);
            }
        }
        ParcelAssignment assignment = new ParcelAssignment();
        assignment.setParcelNo(saved.getParcelNo());
        assignment.setDeliveryBoy(deliveryBoy);
        assignment.setStaffUserId(matchedStaff != null ? matchedStaff.getUserId() : null);
        assignment.setAssignedBy(actor != null ? actor.fullName() : "Dispatcher");
        assignment.setActive(true);
        assignment.setAssignedAt(now);
        assignmentRepository.save(assignment);

        if (matchedStaff != null && matchedStaff.getUserId() != null) {
            notificationService.notifyUser(matchedStaff.getUserId(), saved.getParcelNo(),
                    "New Delivery Assigned", "Parcel " + saved.getParcelNo() + " (" + saved.getArea() + ") assigned to you.", "ASSIGNMENT");
        }
        auditService.record("PARCEL_ASSIGNED", "PARCEL", saved.getParcelNo(), "Assigned " + saved.getParcelNo() + " to " + deliveryBoy,
                prevBoy, deliveryBoy);

        return toResponse(saved);
    }

    @Transactional
    public ParcelResponse updateSenderPhone(String parcelNoOrTracking, UpdatePhoneRequest req) {
        if (req == null) {
            throw new BadRequestException("Request body is required.");
        }
        String raw = normalizeBlank(req.senderPhone());
        if (raw == null) {
            throw new BadRequestException("10-digit mobile number is required.");
        }
        String digits = raw.replaceAll("\\D", "");
        if (!digits.matches("^\\d{10}$")) {
            throw new BadRequestException("Mobile number must be exactly 10 digits.");
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        parcel.setSenderPhone(digits);
        parcel.setUpdatedAt(LocalDateTime.now());
        return toResponse(parcelRepository.save(parcel));
    }

    @Transactional
    public ParcelResponse updateStatus(String parcelNoOrTracking, UpdateStatusRequest req) {
        if (req == null || req.status() == null) {
            throw new BadRequestException("Target status is required.");
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        ParcelStatus current = parcel.getStatus();
        ParcelStatus next = req.status();
        AuthUserResponse actor = AuthContextHolder.get();

        if (actor != null && "STAFF".equalsIgnoreCase(actor.role())) {
            String myStaffName = resolveStaffName(actor);
            if (!isAssignedToCurrentStaff(parcel, actor, myStaffName)) {
                throw new ForbiddenException("Access denied: parcel " + parcel.getParcelNo() + " is not assigned to you.");
            }
            if (next == ParcelStatus.RETURN_APPROVED || next == ParcelStatus.RETURN_REJECTED
                    || next == ParcelStatus.RETURNED || next == ParcelStatus.CANCELLED) {
                throw new ForbiddenException("Only Admin can approve returns, reject returns, or cancel parcels.");
            }
        }

        if (current == next) {
            throw new BadRequestException("Parcel " + parcel.getParcelNo() + " is already " + current + ".");
        }
        if (current == ParcelStatus.DELIVERED || current == ParcelStatus.RETURNED
                || current == ParcelStatus.RETURNED_TO_SENDER || current == ParcelStatus.CANCELLED) {
            throw new BadRequestException("Parcel " + parcel.getParcelNo() + " is already finalized as " + current + ".");
        }

        validateTransition(current, next, parcel.getParcelNo());

        if (next == ParcelStatus.OUT && normalizeBlank(parcel.getDeliveryBoy()) == null) {
            if (actor != null && "STAFF".equalsIgnoreCase(actor.role())) {
                parcel.setDeliveryBoy(resolveStaffName(actor));
                parcel.setAssignedStaffUserId(actor.id());
            } else {
                throw new BadRequestException("Assign a delivery staff before marking parcel OUT.");
            }
        }

        LocalDateTime now = LocalDateTime.now();
        if (next == ParcelStatus.DELIVERED) {
            BigDecimal total = parcel.getAmount() != null ? parcel.getAmount() : BigDecimal.ZERO;
            BigDecimal paid = parcel.getPaidAmount() != null
                    ? parcel.getPaidAmount()
                    : (parcel.getPaymentType() == PaymentType.PAID ? total : BigDecimal.ZERO);
            BigDecimal remaining = total.subtract(paid);

            if ((parcel.getPaymentType() == PaymentType.TOPAY || parcel.getPaymentType() == PaymentType.PARTIALLY_PAID)
                    && remaining.compareTo(BigDecimal.ZERO) > 0) {
                PaymentMode mode = req.paymentMode() != null ? req.paymentMode() : parcel.getPaymentMode();
                if (mode == null) {
                    throw new BadRequestException("TOPAY parcel requires paymentMode (CASH, UPI, CARD, BANK_TRANSFER, OTHER) before marking DELIVERED.");
                }
                BigDecimal collected = req.collectedAmount() != null ? req.collectedAmount() : remaining;
                if (collected.compareTo(BigDecimal.ZERO) <= 0 || collected.compareTo(remaining) > 0) {
                    throw new BadRequestException("Collected amount must be between 0 and remaining balance (" + remaining + ").");
                }
                PaymentTransaction tx = new PaymentTransaction();
                tx.setPaymentRef("PAY-" + parcel.getParcelNo() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
                tx.setParcelNo(parcel.getParcelNo());
                tx.setAmount(collected);
                tx.setRefundedAmount(BigDecimal.ZERO);
                tx.setPaymentMode(mode);
                tx.setPaymentStatus("SUCCESS");
                tx.setCollectedByUserId(actor != null ? actor.id() : null);
                tx.setCollectedByName(actor != null ? actor.fullName() : resolveStaffName(parcel));
                tx.setNotes("Collected on delivery");
                tx.setCollectedAt(now);
                paymentRepository.save(tx);

                parcel.setPaymentMode(mode);
                BigDecimal updatedPaid = paid.add(collected);
                parcel.setPaidAmount(updatedPaid);
                parcel.setCollectionStatus(updatedPaid.compareTo(total) >= 0 ? CollectionStatus.FULLY_COLLECTED : CollectionStatus.PARTIALLY_COLLECTED);
                if (updatedPaid.compareTo(total) < 0) {
                    parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
                }
            } else if (parcel.getPaymentType() == PaymentType.ACCOUNT && (req.paymentMode() != null
                    || (req.collectedAmount() != null && req.collectedAmount().compareTo(BigDecimal.ZERO) > 0))) {
                throw new ForbiddenException("Delivery staff cannot collect ACCOUNT payments. ACCOUNT balances settle via Shop Pending.");
            }
            parcel.setDeliveredDate(LocalDate.now());
            parcel.setDeliveryTimestamp(now);
        }

        if (next == ParcelStatus.FAILED) {
            String reason = normalizeBlank(req.remarks());
            if (reason == null) {
                throw new BadRequestException("Failure reason is required when marking a parcel FAILED.");
            }
            parcel.setFailureReason(reason);
            parcel.setDeliveryTimestamp(now);
            LocalDate baseDate = parcel.getScheduledDeliveryDate() != null ? parcel.getScheduledDeliveryDate() : LocalDate.now();
            parcel.setScheduledDeliveryDate(baseDate.plusDays(1));
        }

        if (next == ParcelStatus.CANCELLED) {
            parcel.setCancelledAt(now);
            parcel.setCancelledBy(actor != null ? actor.fullName() : "Operator");
            parcel.setCancelledReason(normalizeBlank(req.remarks()) != null ? normalizeBlank(req.remarks()) : "Cancelled by operator");
        }

        parcel.setStatus(next);
        parcel.setUpdatedAt(now);
        Parcel saved = parcelRepository.save(parcel);

        String remarks = normalizeBlank(req.remarks()) != null ? normalizeBlank(req.remarks()) : defaultStatusRemark(next, saved.getDeliveryBoy());
        String location = normalizeBlank(req.location()) != null ? normalizeBlank(req.location()) : saved.getArea();
        appendStatusHistory(saved.getParcelNo(), next, remarks, location, actor);

        auditService.record("PARCEL_STATUS_UPDATED", "PARCEL", saved.getParcelNo(),
                saved.getParcelNo() + " status changed " + current + " -> " + next);
        notifyParcelCustomer(saved, "Parcel " + next.name().replace('_', ' '),
                "Parcel " + saved.getParcelNo() + " is now " + next.name().replace('_', ' ') + ".");

        return toResponse(saved);
    }

    private static void validateTransition(ParcelStatus current, ParcelStatus next, String parcelNo) {
        boolean valid = switch (current) {
            case BOOKED -> next == ParcelStatus.PICKED_UP || next == ParcelStatus.IN_TRANSIT || next == ParcelStatus.OUT || next == ParcelStatus.DELIVERED || next == ParcelStatus.FAILED || next == ParcelStatus.CANCELLED;
            case PICKED_UP -> next == ParcelStatus.IN_TRANSIT || next == ParcelStatus.OUT || next == ParcelStatus.DELIVERED || next == ParcelStatus.FAILED || next == ParcelStatus.CANCELLED;
            case IN_TRANSIT -> next == ParcelStatus.OUT || next == ParcelStatus.DELIVERED || next == ParcelStatus.FAILED || next == ParcelStatus.RETURNED || next == ParcelStatus.CANCELLED;
            case OUT -> next == ParcelStatus.DELIVERED || next == ParcelStatus.FAILED || next == ParcelStatus.RETURNED || next == ParcelStatus.CANCELLED;
            case FAILED -> next == ParcelStatus.BOOKED || next == ParcelStatus.OUT || next == ParcelStatus.DELIVERED || next == ParcelStatus.RETURN_REQUESTED || next == ParcelStatus.RETURN_APPROVED || next == ParcelStatus.RETURNED || next == ParcelStatus.CANCELLED;
            case RETURN_REQUESTED -> next == ParcelStatus.RETURN_APPROVED || next == ParcelStatus.RETURN_REJECTED;
            case RETURN_REJECTED -> next == ParcelStatus.BOOKED || next == ParcelStatus.RETURN_REQUESTED || next == ParcelStatus.DELIVERED;
            case RETURN_APPROVED -> next == ParcelStatus.RETURN_IN_TRANSIT;
            case RETURN_IN_TRANSIT -> next == ParcelStatus.RETURNED_TO_SENDER;
            default -> false;
        };
        if (!valid) {
            throw new BadRequestException("Invalid transition from " + current + " to " + next + " for parcel " + parcelNo + ".");
        }
    }

    private static String defaultStatusRemark(ParcelStatus status, String deliveryBoy) {
        return switch (status) {
            case BOOKED -> "Parcel booked at counter";
            case PICKED_UP -> "Parcel picked up from sender";
            case IN_TRANSIT -> "Parcel in transit to destination hub";
            case OUT -> deliveryBoy != null ? "Out for delivery with " + deliveryBoy : "Out for delivery";
            case DELIVERED -> "Parcel delivered to recipient";
            case FAILED -> "Delivery attempt failed";
            case RETURN_REQUESTED -> "Return requested after failed delivery";
            case RETURN_APPROVED -> "Return approved by Admin";
            case RETURN_REJECTED -> "Return rejected by Admin";
            case RETURN_IN_TRANSIT -> "Approved return in transit";
            case RETURNED_TO_SENDER -> "Returned to sender";
            case RETURNED -> "Parcel returned to hub";
            case CANCELLED -> "Parcel cancelled";
        };
    }

    private boolean isAssignedToCurrentStaff(Parcel p, AuthUserResponse actor, String staffName) {
        if (actor == null) return false;
        if (actor.id() != null && actor.id().equals(p.getAssignedStaffUserId())) {
            return true;
        }
        if (staffName != null && p.getDeliveryBoy() != null && p.getDeliveryBoy().equalsIgnoreCase(staffName)) {
            return true;
        }
        LocalDate sched = p.getScheduledDeliveryDate() != null
                ? p.getScheduledDeliveryDate()
                : (p.getBookedDate() != null ? p.getBookedDate().toLocalDate() : null);
        if (sched != null) {
            DailyStaffAssignment dateAssign = dailyAssignmentRepository
                    .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(sched)
                    .orElse(null);
            if (dateAssign != null && ((actor.id() != null && actor.id().equals(dateAssign.getStaffUserId()))
                    || (staffName != null && dateAssign.getStaffName().equalsIgnoreCase(staffName)))) {
                return true;
            }
        }
        return false;
    }

    private ParcelDetailResponse buildDetailResponse(Parcel parcel, boolean includePayments) {
        ParcelResponse dto = toResponse(parcel);
        List<StatusHistoryResponse> history = historyRepository.findByParcelNoOrderByCreatedAtAscIdAsc(parcel.getParcelNo())
                .stream()
                .map(h -> new StatusHistoryResponse(h.getId(), h.getParcelNo(), h.getStatus(), h.getRemarks(), h.getLocation(), h.getUpdatedByName(), h.getCreatedAt()))
                .toList();
        List<PaymentTransactionResponse> payments = includePayments
                ? paymentRepository.findByParcelNoOrderByCollectedAtDescIdDesc(parcel.getParcelNo()).stream().map(PaymentService::toDto).toList()
                : List.of();
        ReceiptRecord receipt = receiptRepository.findByParcelNo(parcel.getParcelNo()).orElse(null);
        CompanySettings settings = settingsRepository.findById(1L).orElseGet(CompanySettings::new);
        return new ParcelDetailResponse(
                dto,
                history,
                payments,
                receipt != null ? receipt.getReceiptNumber() : "RCP-" + parcel.getParcelNo(),
                settings
        );
    }

    private ParcelResponse toResponse(Parcel parcel) {
        String receiptNo = receiptRepository.findByParcelNo(parcel.getParcelNo())
                .map(ReceiptRecord::getReceiptNumber)
                .orElse("RCP-" + parcel.getParcelNo());
        return ParcelResponse.from(parcel, receiptNo);
    }

    private Parcel findParcelOrThrow(String parcelNoOrTracking) {
        String normalized = normalizeBlank(parcelNoOrTracking);
        if (normalized == null) {
            throw new BadRequestException("parcelNo or trackingNumber is required.");
        }
        String key = normalized.toUpperCase(Locale.ROOT);
        return parcelRepository.findByParcelNoIgnoreCaseOrTrackingNumberIgnoreCase(key, key)
                .orElseThrow(() -> new ResourceNotFoundException("Parcel not found: " + normalized));
    }

    private void enforceCustomerOwnership(Parcel parcel) {
        if (!AuthContextHolder.isCustomer()) {
            return;
        }
        if (!isOwnedByCurrentCustomer(parcel)) {
            throw new ForbiddenException("Access denied: you can only view your own parcels.");
        }
    }

    private boolean isOwnedByCurrentCustomer(Parcel parcel) {
        AuthUserResponse user = AuthContextHolder.get();
        if (user == null) {
            return false;
        }
        if (user.id() != null && user.id().equals(parcel.getCreatedByUserId())) {
            return true;
        }
        if (user.customerId() != null && user.customerId().equals(parcel.getCustomerId())) {
            return true;
        }
        String userPhone = normalizeDigits(user.phone());
        String parcelPhone = normalizeDigits(parcel.getSenderPhone());
        return userPhone != null && userPhone.equals(parcelPhone);
    }

    private void appendStatusHistory(String parcelNo, ParcelStatus status, String remarks, String location, AuthUserResponse actor) {
        ParcelStatusHistory h = new ParcelStatusHistory();
        h.setParcelNo(parcelNo);
        h.setStatus(status);
        h.setRemarks(remarks);
        h.setLocation(location);
        h.setUpdatedByUserId(actor != null ? actor.id() : null);
        h.setUpdatedByName(actor != null ? actor.fullName() : "System");
        h.setCreatedAt(LocalDateTime.now());
        historyRepository.save(h);
    }

    private ReceiptRecord ensureReceiptRecord(Parcel parcel, AuthUserResponse actor) {
        return receiptRepository.findByParcelNo(parcel.getParcelNo()).orElseGet(() -> {
            CompanySettings settings = settingsRepository.findById(1L).orElseGet(CompanySettings::new);
            ReceiptRecord r = new ReceiptRecord();
            r.setParcelNo(parcel.getParcelNo());
            r.setReceiptNumber("RCP-" + parcel.getParcelNo());
            r.setIssuedBy(actor != null ? actor.fullName() : "System");
            r.setCompanyNameSnapshot(settings.getCompanyName());
            r.setFooterSnapshot(settings.getReceiptFooter());
            r.setCreatedAt(LocalDateTime.now());
            return receiptRepository.save(r);
        });
    }

    private Long resolveOrCreateCustomer(
            Long customerId,
            String name,
            String rawPhone,
            String address,
            String area,
            AuthUserResponse actor,
            LocalDateTime now
    ) {
        if (customerId != null) {
            return customerRepository.findById(customerId).map(Customer::getId).orElse(customerId);
        }
        if (actor != null && "CUSTOMER".equalsIgnoreCase(actor.role()) && actor.customerId() != null) {
            return actor.customerId();
        }
        String phone = normalizeDigits(rawPhone);
        if (phone != null && phone.length() == 10) {
            Optional<Customer> existing = customerRepository.findByPhone(phone);
            if (existing.isPresent()) {
                return existing.get().getId();
            }
            Customer c = new Customer();
            c.setName(name);
            c.setPhone(phone);
            c.setAddress(address);
            c.setArea(area);
            c.setActive(true);
            c.setCreatedAt(now);
            c.setUpdatedAt(now);
            return customerRepository.save(c).getId();
        }
        return null;
    }

    private void notifyParcelCustomer(Parcel parcel, String title, String message) {
        if (parcel.getCustomerId() == null) {
            return;
        }
        customerRepository.findById(parcel.getCustomerId())
                .map(Customer::getUserId)
                .filter(Objects::nonNull)
                .ifPresent(uid -> notificationService.notifyUser(uid, parcel.getParcelNo(), title, message, "PARCEL_UPDATE"));
    }

    private String resolveStaffName(AuthUserResponse actor) {
        if (actor == null) {
            return "Staff";
        }
        return staffRepository.findByUserId(actor.id())
                .map(StaffProfile::getName)
                .orElse(actor.fullName());
    }

    private static String resolveStaffName(Parcel parcel) {
        return parcel.getDeliveryBoy() != null && !parcel.getDeliveryBoy().isBlank() ? parcel.getDeliveryBoy() : "Staff";
    }

    private static boolean matchesSearch(Parcel p, String qLower) {
        return (p.getParcelNo() != null && p.getParcelNo().toLowerCase(Locale.ROOT).contains(qLower))
                || (p.getTrackingNumber() != null && p.getTrackingNumber().toLowerCase(Locale.ROOT).contains(qLower))
                || (p.getShopName() != null && p.getShopName().toLowerCase(Locale.ROOT).contains(qLower))
                || (p.getDeliveryShop() != null && p.getDeliveryShop().toLowerCase(Locale.ROOT).contains(qLower))
                || (p.getSenderPhone() != null && p.getSenderPhone().toLowerCase(Locale.ROOT).contains(qLower))
                || (p.getArea() != null && p.getArea().toLowerCase(Locale.ROOT).contains(qLower));
    }

    private String generateNextParcelNo() {
        int maxNum = 0;
        for (String existing : parcelRepository.findAllParcelNos()) {
            if (existing != null && existing.matches("^[pP]\\d+$")) {
                int num = Integer.parseInt(existing.substring(1));
                if (num > maxNum) {
                    maxNum = num;
                }
            }
        }
        return String.format("P%03d", maxNum + 1);
    }

    private static String generateTrackingNumber(LocalDateTime bookedDate, String parcelNo) {
        String digits = parcelNo.replaceAll("[^0-9]", "");
        String suffix = String.format("%03d", Integer.parseInt(digits.isEmpty() ? "1" : digits));
        return "AMP" + bookedDate.format(TRACK_DATE_FMT) + suffix;
    }

    private String extractImageExtension(MultipartFile file) {
        String original = file.getOriginalFilename();
        if (original != null && original.contains(".")) {
            String ext = original.substring(original.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            if (ALLOWED_IMAGE_EXT.contains(ext)) {
                return ext;
            }
        }
        String contentType = file.getContentType();
        if (contentType != null && contentType.startsWith("image/")) {
            String sub = contentType.substring("image/".length()).toLowerCase(Locale.ROOT);
            if ("jpeg".equals(sub)) {
                return "jpg";
            }
            if (ALLOWED_IMAGE_EXT.contains(sub)) {
                return sub;
            }
        }
        throw new BadRequestException("Only image files (jpg, jpeg, png, webp, gif) are allowed.");
    }

    private static String requireText(String value, String message) {
        String trimmed = normalizeBlank(value);
        if (trimmed == null) {
            throw new BadRequestException(message);
        }
        return trimmed;
    }

    private static String normalizeDigits(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String d = raw.replaceAll("\\D", "");
        if (d.length() == 12 && d.startsWith("91")) {
            d = d.substring(2);
        }
        return d.isEmpty() ? null : d;
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
