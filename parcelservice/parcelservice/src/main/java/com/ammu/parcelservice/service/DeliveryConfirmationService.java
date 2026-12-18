package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.AttemptResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.CollectionReportResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.ConfirmDeliveryRequest;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.DailyDeliveryParcelItem;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.DailyDeliverySummaryResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.HandoverRequest;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.HandoverResponse;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.Customer;
import com.ammu.parcelservice.entity.DeliveryAttempt;
import com.ammu.parcelservice.entity.DriverHandover;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.ParcelStatusHistory;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.DeliveryAttemptRepository;
import com.ammu.parcelservice.repository.DriverHandoverRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ParcelStatusHistoryRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * Staff-focused delivery confirmation, independent collection tracking, failed attempts ledger,
 * date-wise history, and driver cash handover reporting.
 */
@Service
public class DeliveryConfirmationService {

    private final ParcelRepository parcelRepository;
    private final DeliveryAttemptRepository attemptRepository;
    private final DriverHandoverRepository handoverRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final ParcelStatusHistoryRepository historyRepository;
    private final StaffProfileRepository staffRepository;
    private final CustomerRepository customerRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public DeliveryConfirmationService(
            ParcelRepository parcelRepository,
            DeliveryAttemptRepository attemptRepository,
            DriverHandoverRepository handoverRepository,
            PaymentTransactionRepository paymentRepository,
            ParcelStatusHistoryRepository historyRepository,
            StaffProfileRepository staffRepository,
            CustomerRepository customerRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.parcelRepository = parcelRepository;
        this.attemptRepository = attemptRepository;
        this.handoverRepository = handoverRepository;
        this.paymentRepository = paymentRepository;
        this.historyRepository = historyRepository;
        this.staffRepository = staffRepository;
        this.customerRepository = customerRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public DailyDeliverySummaryResponse getDailyDeliveries(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        LocalDate today = LocalDate.now();
        boolean isToday = targetDate.equals(today);

        StaffProfile driver = resolveSingleDriver();
        List<DeliveryAttempt> dateAttempts = attemptRepository.findByDeliveryDateOrderByDeliveryTimestampDescIdDesc(targetDate);
        Map<String, List<DeliveryAttempt>> attemptsByDateParcel = new LinkedHashMap<>();
        for (DeliveryAttempt a : dateAttempts) {
            attemptsByDateParcel.computeIfAbsent(a.getParcelNo(), ignored -> new ArrayList<>()).add(a);
        }

        List<Parcel> allParcels = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc();
        List<DailyDeliveryParcelItem> items = new ArrayList<>();

        long deliveredCount = 0;
        long pendingCount = 0;
        long failedCount = 0;
        BigDecimal expectedTotal = BigDecimal.ZERO;
        BigDecimal collectedTotal = BigDecimal.ZERO;
        BigDecimal outstandingTotal = BigDecimal.ZERO;

        for (Parcel p : allParcels) {
            if (p.getStatus() == ParcelStatus.CANCELLED) {
                continue;
            }
            if (!matchesDateScope(p, targetDate, isToday, attemptsByDateParcel.containsKey(p.getParcelNo()))) {
                continue;
            }

            List<AttemptResponse> history = attemptRepository
                    .findByParcelNoOrderByDeliveryTimestampDescIdDesc(p.getParcelNo())
                    .stream()
                    .map(DeliveryConfirmationService::toAttemptDto)
                    .toList();

            BigDecimal expected = safe(p.getAmount());
            BigDecimal collected = resolvePaidAmount(p);
            BigDecimal outstanding = expected.subtract(collected).max(BigDecimal.ZERO);
            CollectionStatus colStatus = resolveCollectionStatus(expected, collected, p.getCollectionStatus());

            ParcelStatus effectiveStatus = resolveEffectiveDateStatus(p, targetDate, attemptsByDateParcel.get(p.getParcelNo()));
            if (effectiveStatus == ParcelStatus.DELIVERED) {
                deliveredCount++;
            } else if (effectiveStatus == ParcelStatus.FAILED) {
                failedCount++;
            } else {
                pendingCount++;
            }

            expectedTotal = expectedTotal.add(expected);
            collectedTotal = collectedTotal.add(collected);
            outstandingTotal = outstandingTotal.add(outstanding);

            String customerName = resolveCustomerName(p);
            String phone = resolveCustomerPhone(p);

            items.add(new DailyDeliveryParcelItem(
                    p.getParcelNo(),
                    p.getTrackingNumber(),
                    customerName,
                    phone,
                    p.getReceiverAddr(),
                    p.getArea(),
                    p.getBoxCount(),
                    effectiveStatus,
                    expected,
                    collected,
                    outstanding,
                    colStatus,
                    p.getPaymentType() != null ? p.getPaymentType().name() : "TOPAY",
                    p.getPaymentMode(),
                    p.getDeliveryTimestamp(),
                    p.getFailureReason(),
                    p.getScheduledDeliveryDate() != null ? p.getScheduledDeliveryDate() : (p.getBookedDate() != null ? p.getBookedDate().toLocalDate() : targetDate),
                    p.getDeliveryBoy() != null && !p.getDeliveryBoy().isBlank() ? p.getDeliveryBoy() : driver.getName(),
                    history.size(),
                    history
            ));
        }

        items.sort(Comparator.comparing(DailyDeliveryParcelItem::deliveryStatus, (a, b) -> statusPriority(a) - statusPriority(b))
                .thenComparing(DailyDeliveryParcelItem::parcelNo));

        return new DailyDeliverySummaryResponse(
                targetDate,
                driver.getId(),
                driver.getName(),
                items.size(),
                deliveredCount,
                pendingCount,
                failedCount,
                expectedTotal,
                collectedTotal,
                outstandingTotal,
                items
        );
    }

    @Transactional(readOnly = true)
    public List<AttemptResponse> getParcelAttempts(String parcelNo) {
        Parcel p = findParcelOrThrow(parcelNo);
        return attemptRepository.findByParcelNoOrderByDeliveryTimestampDescIdDesc(p.getParcelNo())
                .stream()
                .map(DeliveryConfirmationService::toAttemptDto)
                .toList();
    }

    @Transactional
    public synchronized DailyDeliveryParcelItem confirmDelivery(String parcelNoOrTracking, ConfirmDeliveryRequest req) {
        if (req == null || req.status() == null) {
            throw new BadRequestException("Delivery status (DELIVERED or FAILED) is required.");
        }
        if (req.status() != ParcelStatus.DELIVERED && req.status() != ParcelStatus.FAILED) {
            throw new BadRequestException("Only DELIVERED or FAILED confirmation is allowed here.");
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() == ParcelStatus.DELIVERED) {
            throw new BadRequestException("Parcel " + parcel.getParcelNo() + " is already delivered. Use Collect Payment if balance remains.");
        }
        if (parcel.getStatus() == ParcelStatus.CANCELLED || parcel.getStatus() == ParcelStatus.RETURNED) {
            throw new BadRequestException("Cannot confirm delivery on finalized parcel (" + parcel.getStatus() + ").");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        StaffProfile driver = resolveSingleDriver();
        LocalDateTime now = LocalDateTime.now().withNano(0);
        LocalDate deliveryDate = req.deliveryDate() != null ? req.deliveryDate() : LocalDate.now();

        BigDecimal totalExpected = safe(parcel.getAmount());
        BigDecimal alreadyPaid = resolvePaidAmount(parcel);
        BigDecimal remainingAllowed = totalExpected.subtract(alreadyPaid).max(BigDecimal.ZERO);

        if (req.status() == ParcelStatus.DELIVERED) {
            BigDecimal collectedNow = req.collectedAmount() != null ? req.collectedAmount() : remainingAllowed;
            if (collectedNow.compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Collected amount cannot be negative.");
            }
            if (collectedNow.compareTo(remainingAllowed) > 0) {
                throw new BadRequestException("Collected amount (" + collectedNow + ") cannot exceed expected remaining amount (" + remainingAllowed + ").");
            }

            PaymentMode method = req.paymentMethod();
            if (collectedNow.compareTo(BigDecimal.ZERO) > 0 && method == null) {
                throw new BadRequestException("Payment method (CASH, UPI, or CARD) is required when collected amount is greater than 0.");
            }

            if (collectedNow.compareTo(BigDecimal.ZERO) > 0) {
                PaymentTransaction tx = new PaymentTransaction();
                tx.setPaymentRef("PAY-" + parcel.getParcelNo() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
                tx.setParcelNo(parcel.getParcelNo());
                tx.setAmount(collectedNow);
                tx.setPaymentMode(method);
                tx.setPaymentStatus("SUCCESS");
                tx.setCollectedByUserId(actor != null ? actor.id() : driver.getUserId());
                tx.setCollectedByName(driver.getName());
                tx.setNotes(normalizeBlank(req.notes()) != null ? normalizeBlank(req.notes()) : "Confirmed on delivery");
                tx.setCollectedAt(now);
                paymentRepository.save(tx);
                parcel.setPaymentMode(method);
            }

            BigDecimal newTotalPaid = alreadyPaid.add(collectedNow);
            BigDecimal newOutstanding = totalExpected.subtract(newTotalPaid).max(BigDecimal.ZERO);
            CollectionStatus colStatus = computeCollectionStatus(totalExpected, newTotalPaid);

            parcel.setPaidAmount(newTotalPaid);
            parcel.setCollectionStatus(colStatus);
            if (newTotalPaid.compareTo(BigDecimal.ZERO) > 0 && newTotalPaid.compareTo(totalExpected) < 0) {
                parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
            }
            parcel.setStatus(ParcelStatus.DELIVERED);
            parcel.setDeliveredDate(deliveryDate);
            parcel.setScheduledDeliveryDate(deliveryDate);
            parcel.setDeliveryTimestamp(now);
            parcel.setFailureReason(null);
            if (parcel.getDeliveryBoy() == null || parcel.getDeliveryBoy().isBlank()) {
                parcel.setDeliveryBoy(driver.getName());
            }
            parcel.setUpdatedAt(now);
            parcelRepository.save(parcel);

            DeliveryAttempt attempt = new DeliveryAttempt();
            attempt.setParcelNo(parcel.getParcelNo());
            attempt.setDriverId(driver.getId());
            attempt.setDriverName(parcel.getDeliveryBoy());
            attempt.setDeliveryDate(deliveryDate);
            attempt.setDeliveryStatus(ParcelStatus.DELIVERED);
            attempt.setExpectedAmount(totalExpected);
            attempt.setCollectedAmount(collectedNow);
            attempt.setOutstandingAmount(newOutstanding);
            attempt.setCollectionStatus(colStatus);
            attempt.setPaymentMethod(method);
            attempt.setNotes(normalizeBlank(req.notes()) != null ? normalizeBlank(req.notes()) : "Delivered successfully");
            attempt.setDeliveryTimestamp(now);
            attempt.setCreatedAt(now);
            attemptRepository.save(attempt);

            String historyRemark = "Delivered (" + colStatus.name().replace('_', ' ') + ", collected ₹" + collectedNow + ")";
            appendStatusHistory(parcel.getParcelNo(), ParcelStatus.DELIVERED, historyRemark, parcel.getArea(), actor);
            auditService.record("DELIVERY_CONFIRMED", "PARCEL", parcel.getParcelNo(),
                    "Delivered " + parcel.getParcelNo() + " by " + parcel.getDeliveryBoy() + ", collected ₹" + collectedNow + " (" + colStatus + ")");
            notifyCustomer(parcel, "Parcel Delivered", "Parcel " + parcel.getParcelNo() + " was delivered. Collected ₹" + collectedNow + ".");
        } else {
            String reason = normalizeBlank(req.failureReason());
            if (reason == null) {
                throw new BadRequestException("Failure reason is required (Customer Unavailable, Customer Refused, Wrong Address, Other).");
            }
            String fullReason = normalizeBlank(req.notes()) != null && !reason.equalsIgnoreCase(req.notes().trim())
                    ? reason + " — " + req.notes().trim()
                    : reason;

            CollectionStatus colStatus = computeCollectionStatus(totalExpected, alreadyPaid);
            BigDecimal outstanding = totalExpected.subtract(alreadyPaid).max(BigDecimal.ZERO);

            parcel.setStatus(ParcelStatus.FAILED);
            parcel.setFailureReason(fullReason);
            parcel.setScheduledDeliveryDate(deliveryDate);
            parcel.setDeliveryTimestamp(now);
            parcel.setCollectionStatus(colStatus);
            if (parcel.getDeliveryBoy() == null || parcel.getDeliveryBoy().isBlank()) {
                parcel.setDeliveryBoy(driver.getName());
            }
            parcel.setUpdatedAt(now);
            parcelRepository.save(parcel);

            DeliveryAttempt attempt = new DeliveryAttempt();
            attempt.setParcelNo(parcel.getParcelNo());
            attempt.setDriverId(driver.getId());
            attempt.setDriverName(parcel.getDeliveryBoy());
            attempt.setDeliveryDate(deliveryDate);
            attempt.setDeliveryStatus(ParcelStatus.FAILED);
            attempt.setExpectedAmount(totalExpected);
            attempt.setCollectedAmount(BigDecimal.ZERO);
            attempt.setOutstandingAmount(outstanding);
            attempt.setCollectionStatus(colStatus);
            attempt.setFailureReason(reason);
            attempt.setNotes(normalizeBlank(req.notes()));
            attempt.setDeliveryTimestamp(now);
            attempt.setCreatedAt(now);
            attemptRepository.save(attempt);

            appendStatusHistory(parcel.getParcelNo(), ParcelStatus.FAILED, "Delivery failed: " + fullReason, parcel.getArea(), actor);
            auditService.record("DELIVERY_FAILED", "PARCEL", parcel.getParcelNo(),
                    "Attempt failed for " + parcel.getParcelNo() + ": " + fullReason);
            notificationService.notifyRole("ADMIN", parcel.getParcelNo(), "Delivery Failed",
                    parcel.getParcelNo() + " failed (" + reason + ") and stays in pending/rescheduled queue.", "WARNING");
            notifyCustomer(parcel, "Delivery Attempt Failed", "Attempt for parcel " + parcel.getParcelNo() + " failed: " + reason + ". Will be rescheduled.");
        }

        List<AttemptResponse> attempts = getParcelAttempts(parcel.getParcelNo());
        BigDecimal totalPaid = resolvePaidAmount(parcel);
        BigDecimal outAmt = safe(parcel.getAmount()).subtract(totalPaid).max(BigDecimal.ZERO);
        return new DailyDeliveryParcelItem(
                parcel.getParcelNo(),
                parcel.getTrackingNumber(),
                resolveCustomerName(parcel),
                resolveCustomerPhone(parcel),
                parcel.getReceiverAddr(),
                parcel.getArea(),
                parcel.getBoxCount(),
                parcel.getStatus(),
                safe(parcel.getAmount()),
                totalPaid,
                outAmt,
                resolveCollectionStatus(safe(parcel.getAmount()), totalPaid, parcel.getCollectionStatus()),
                parcel.getPaymentType() != null ? parcel.getPaymentType().name() : "TOPAY",
                parcel.getPaymentMode(),
                parcel.getDeliveryTimestamp(),
                parcel.getFailureReason(),
                parcel.getScheduledDeliveryDate(),
                parcel.getDeliveryBoy(),
                attempts.size(),
                attempts
        );
    }

    @Transactional(readOnly = true)
    public CollectionReportResponse getCollectionReport(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        DailyDeliverySummaryResponse daily = getDailyDeliveries(targetDate);
        StaffProfile driver = resolveSingleDriver();

        BigDecimal cashCol = BigDecimal.ZERO;
        BigDecimal upiCol = BigDecimal.ZERO;
        BigDecimal cardCol = BigDecimal.ZERO;
        BigDecimal otherCol = BigDecimal.ZERO;

        for (PaymentTransaction tx : paymentRepository.findAll()) {
            if (!"SUCCESS".equalsIgnoreCase(tx.getPaymentStatus())) {
                continue;
            }
            if (tx.getCollectedAt() == null || !targetDate.equals(tx.getCollectedAt().toLocalDate())) {
                continue;
            }
            BigDecimal amt = safe(tx.getAmount());
            if (tx.getPaymentMode() == PaymentMode.CASH) {
                cashCol = cashCol.add(amt);
            } else if (tx.getPaymentMode() == PaymentMode.UPI) {
                upiCol = upiCol.add(amt);
            } else if (tx.getPaymentMode() == PaymentMode.CARD) {
                cardCol = cardCol.add(amt);
            } else {
                otherCol = otherCol.add(amt);
            }
        }

        BigDecimal actuallyCollected = cashCol.add(upiCol).add(cardCol).add(otherCol);

        List<HandoverResponse> handovers = handoverRepository
                .findByHandoverDateOrderByHandoverTimestampDescIdDesc(targetDate)
                .stream()
                .map(DeliveryConfirmationService::toHandoverDto)
                .toList();

        BigDecimal amountHandedOver = handovers.stream()
                .map(HandoverResponse::amountHandover)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal driverRemainingBalance = cashCol.subtract(amountHandedOver);

        return new CollectionReportResponse(
                targetDate,
                driver.getId(),
                driver.getName(),
                daily.expectedCollectionTotal(),
                actuallyCollected,
                daily.outstandingAmount(),
                cashCol,
                upiCol,
                cardCol,
                otherCol,
                amountHandedOver,
                driverRemainingBalance,
                handovers
        );
    }

    @Transactional
    public CollectionReportResponse recordHandover(HandoverRequest req) {
        if (req == null || req.amountHandover() == null || req.amountHandover().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Handover amount must be greater than 0.");
        }
        LocalDate targetDate = req.date() != null ? req.date() : LocalDate.now();
        StaffProfile driver = req.driverId() != null
                ? staffRepository.findById(req.driverId()).orElseGet(this::resolveSingleDriver)
                : resolveSingleDriver();

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);

        DriverHandover dh = new DriverHandover();
        dh.setHandoverRef("HND-" + targetDate.toString().replace("-", "") + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase(Locale.ROOT));
        dh.setDriverId(driver.getId());
        dh.setDriverName(driver.getName());
        dh.setHandoverDate(targetDate);
        dh.setAmountHandover(req.amountHandover());
        dh.setNotes(normalizeBlank(req.notes()) != null ? normalizeBlank(req.notes()) : "Office cash handover");
        dh.setRecordedByUserId(actor != null ? actor.id() : null);
        dh.setRecordedByName(actor != null ? actor.fullName() : "Staff");
        dh.setHandoverTimestamp(now);
        handoverRepository.save(dh);

        auditService.record("DRIVER_HANDOVER", "HANDOVER", dh.getHandoverRef(),
                "Recorded ₹" + req.amountHandover() + " handed over by " + driver.getName() + " for " + targetDate);
        notificationService.notifyRole("ADMIN", null, "Driver Cash Handover",
                driver.getName() + " handed over ₹" + req.amountHandover() + " for " + targetDate + ".", "PAYMENT");

        return getCollectionReport(targetDate);
    }

    private StaffProfile resolveSingleDriver() {
        AuthUserResponse actor = AuthContextHolder.get();
        if (actor != null && "STAFF".equalsIgnoreCase(actor.role()) && actor.id() != null) {
            return staffRepository.findByUserId(actor.id()).orElseGet(() -> fallbackDriver(actor.fullName()));
        }
        List<StaffProfile> active = staffRepository.findByActiveTrueOrderByNameAsc();
        if (!active.isEmpty()) {
            return active.get(0);
        }
        return fallbackDriver("Ravi");
    }

    private static StaffProfile fallbackDriver(String name) {
        StaffProfile sp = new StaffProfile();
        sp.setId(1L);
        sp.setName(name != null && !name.isBlank() ? name : "Ravi");
        return sp;
    }

    private static boolean matchesDateScope(Parcel p, LocalDate targetDate, boolean isToday, boolean hasAttemptOnDate) {
        if (hasAttemptOnDate) {
            return true;
        }
        LocalDate scheduled = p.getScheduledDeliveryDate();
        LocalDate booked = p.getBookedDate() != null ? p.getBookedDate().toLocalDate() : null;
        LocalDate delivered = p.getDeliveredDate();

        if (targetDate.equals(scheduled) || targetDate.equals(delivered) || (scheduled == null && targetDate.equals(booked))) {
            return true;
        }
        if (isToday) {
            boolean isUnresolved = p.getStatus() == ParcelStatus.BOOKED
                    || p.getStatus() == ParcelStatus.PICKED_UP
                    || p.getStatus() == ParcelStatus.IN_TRANSIT
                    || p.getStatus() == ParcelStatus.OUT
                    || p.getStatus() == ParcelStatus.FAILED;
            if (isUnresolved && (scheduled == null || !scheduled.isAfter(targetDate))) {
                return true;
            }
        }
        return false;
    }

    private static ParcelStatus resolveEffectiveDateStatus(Parcel p, LocalDate targetDate, List<DeliveryAttempt> dateAttempts) {
        if (dateAttempts != null && !dateAttempts.isEmpty() && !targetDate.equals(LocalDate.now())) {
            return dateAttempts.get(0).getDeliveryStatus();
        }
        return p.getStatus();
    }

    private String resolveCustomerName(Parcel p) {
        if (p.getCustomerId() != null) {
            String custName = customerRepository.findById(p.getCustomerId()).map(Customer::getName).orElse(null);
            if (custName != null && !custName.isBlank()) {
                return custName;
            }
        }
        if (p.getDeliveryShop() != null && !p.getDeliveryShop().isBlank()) {
            return p.getDeliveryShop();
        }
        return p.getShopName();
    }

    private String resolveCustomerPhone(Parcel p) {
        if (p.getSenderPhone() != null && !p.getSenderPhone().isBlank()) {
            return p.getSenderPhone();
        }
        if (p.getCustomerId() != null) {
            return customerRepository.findById(p.getCustomerId()).map(Customer::getPhone).orElse(null);
        }
        return null;
    }

    private void appendStatusHistory(String parcelNo, ParcelStatus status, String remarks, String location, AuthUserResponse actor) {
        ParcelStatusHistory h = new ParcelStatusHistory();
        h.setParcelNo(parcelNo);
        h.setStatus(status);
        h.setRemarks(remarks);
        h.setLocation(location);
        h.setUpdatedByUserId(actor != null ? actor.id() : null);
        h.setUpdatedByName(actor != null ? actor.fullName() : "Driver");
        h.setCreatedAt(LocalDateTime.now());
        historyRepository.save(h);
    }

    private void notifyCustomer(Parcel parcel, String title, String message) {
        if (parcel.getCustomerId() == null) return;
        customerRepository.findById(parcel.getCustomerId())
                .map(Customer::getUserId)
                .filter(Objects::nonNull)
                .ifPresent(uid -> notificationService.notifyUser(uid, parcel.getParcelNo(), title, message, "PARCEL_UPDATE"));
    }

    private Parcel findParcelOrThrow(String parcelNoOrTracking) {
        String clean = normalizeBlank(parcelNoOrTracking);
        if (clean == null) {
            throw new BadRequestException("Parcel ID or tracking number is required.");
        }
        String upper = clean.toUpperCase(Locale.ROOT);
        return parcelRepository.findByParcelNoIgnoreCaseOrTrackingNumberIgnoreCase(upper, upper)
                .orElseThrow(() -> new ResourceNotFoundException("Parcel not found: " + clean));
    }

    private static BigDecimal resolvePaidAmount(Parcel p) {
        if (p.getPaidAmount() != null) {
            return p.getPaidAmount();
        }
        if (p.getPaymentType() == PaymentType.PAID || (p.getPaymentType() == PaymentType.TOPAY && p.getPaymentMode() != null)) {
            return safe(p.getAmount());
        }
        return BigDecimal.ZERO;
    }

    private static CollectionStatus computeCollectionStatus(BigDecimal total, BigDecimal paid) {
        if (total.compareTo(BigDecimal.ZERO) > 0 && paid.compareTo(total) >= 0) {
            return CollectionStatus.FULLY_COLLECTED;
        }
        if (paid.compareTo(BigDecimal.ZERO) > 0) {
            return CollectionStatus.PARTIALLY_COLLECTED;
        }
        return CollectionStatus.NOT_COLLECTED;
    }

    private static CollectionStatus resolveCollectionStatus(BigDecimal total, BigDecimal paid, CollectionStatus stored) {
        if (stored != null) {
            return stored;
        }
        return computeCollectionStatus(total, paid);
    }

    private static int statusPriority(ParcelStatus status) {
        return switch (status) {
            case FAILED -> 0;
            case OUT -> 1;
            case IN_TRANSIT -> 2;
            case PICKED_UP -> 3;
            case BOOKED -> 4;
            case DELIVERED -> 5;
            case RETURNED -> 6;
            case CANCELLED -> 7;
        };
    }

    private static AttemptResponse toAttemptDto(DeliveryAttempt a) {
        return new AttemptResponse(
                a.getId(),
                a.getParcelNo(),
                a.getDriverId(),
                a.getDriverName(),
                a.getDeliveryDate(),
                a.getDeliveryStatus(),
                a.getExpectedAmount(),
                a.getCollectedAmount(),
                a.getOutstandingAmount(),
                a.getCollectionStatus(),
                a.getPaymentMethod(),
                a.getFailureReason(),
                a.getNotes(),
                a.getDeliveryTimestamp()
        );
    }

    private static HandoverResponse toHandoverDto(DriverHandover dh) {
        return new HandoverResponse(
                dh.getId(),
                dh.getHandoverRef(),
                dh.getDriverId(),
                dh.getDriverName(),
                dh.getHandoverDate(),
                dh.getAmountHandover(),
                dh.getNotes(),
                dh.getRecordedByName(),
                dh.getHandoverTimestamp()
        );
    }

    private static BigDecimal safe(BigDecimal val) {
        return val != null ? val : BigDecimal.ZERO;
    }

    private static String normalizeBlank(String value) {
        if (value == null) return null;
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }
}
