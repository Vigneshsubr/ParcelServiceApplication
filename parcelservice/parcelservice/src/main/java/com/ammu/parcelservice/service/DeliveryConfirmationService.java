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
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.VerifyHandoverRequest;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.Customer;
import com.ammu.parcelservice.entity.DailyStaffAssignment;
import com.ammu.parcelservice.entity.DeliveryAttempt;
import com.ammu.parcelservice.entity.DriverHandover;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.ParcelStatusHistory;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentRefund;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ForbiddenException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.DailyStaffAssignmentRepository;
import com.ammu.parcelservice.repository.DeliveryAttemptRepository;
import com.ammu.parcelservice.repository.DriverHandoverRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ParcelStatusHistoryRepository;
import com.ammu.parcelservice.repository.PaymentRefundRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Staff-focused delivery confirmation, independent collection tracking, failed attempts ledger,
 * rescheduled queues, date-wise history, and driver cash handover verification/reporting.
 */
@Service
public class DeliveryConfirmationService {

    private final ParcelRepository parcelRepository;
    private final DeliveryAttemptRepository attemptRepository;
    private final DriverHandoverRepository handoverRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final PaymentRefundRepository refundRepository;
    private final ParcelStatusHistoryRepository historyRepository;
    private final StaffProfileRepository staffRepository;
    private final CustomerRepository customerRepository;
    private final DailyStaffAssignmentRepository dailyAssignmentRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public DeliveryConfirmationService(
            ParcelRepository parcelRepository,
            DeliveryAttemptRepository attemptRepository,
            DriverHandoverRepository handoverRepository,
            PaymentTransactionRepository paymentRepository,
            PaymentRefundRepository refundRepository,
            ParcelStatusHistoryRepository historyRepository,
            StaffProfileRepository staffRepository,
            CustomerRepository customerRepository,
            DailyStaffAssignmentRepository dailyAssignmentRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.parcelRepository = parcelRepository;
        this.attemptRepository = attemptRepository;
        this.handoverRepository = handoverRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.historyRepository = historyRepository;
        this.staffRepository = staffRepository;
        this.customerRepository = customerRepository;
        this.dailyAssignmentRepository = dailyAssignmentRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public DailyDeliverySummaryResponse getDailyDeliveries(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        LocalDate today = LocalDate.now();
        boolean isToday = targetDate.equals(today);

        AuthUserResponse actor = AuthContextHolder.get();
        boolean isStaff = actor != null && "STAFF".equalsIgnoreCase(actor.role());
        StaffProfile driver = resolveSingleDriver();
        String myStaffName = driver != null ? driver.getName() : (actor != null ? actor.fullName() : "Staff");

        DailyStaffAssignment dateAssignment = dailyAssignmentRepository
                .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(targetDate)
                .orElse(null);

        String effectiveDriverName = dateAssignment != null ? dateAssignment.getStaffName() : myStaffName;
        Long effectiveDriverId = dateAssignment != null ? dateAssignment.getStaffId() : (driver != null ? driver.getId() : null);
        Long effectiveDriverUserId = dateAssignment != null ? dateAssignment.getStaffUserId() : (driver != null ? driver.getUserId() : null);

        if (isStaff && dateAssignment != null && !isAssignedUser(dateAssignment.getStaffUserId(), dateAssignment.getStaffName(), actor, myStaffName)) {
            return new DailyDeliverySummaryResponse(
                    targetDate,
                    effectiveDriverId,
                    effectiveDriverName,
                    0, 0, 0, 0,
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    List.of(),
                    effectiveDriverUserId,
                    false,
                    "Deliveries for " + targetDate + " are assigned to " + dateAssignment.getStaffName() + ". Only the assigned staff member can view or process them."
            );
        }

        List<DeliveryAttempt> dateAttempts = attemptRepository.findByDeliveryDateOrderByDeliveryTimestampDescIdDesc(targetDate);
        Map<String, List<DeliveryAttempt>> attemptsByDateParcel = new LinkedHashMap<>();
        for (DeliveryAttempt a : dateAttempts) {
            attemptsByDateParcel.computeIfAbsent(a.getParcelNo(), ignored -> new ArrayList<>()).add(a);
        }

        List<Parcel> allParcels = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc();
        List<DailyDeliveryParcelItem> items = new ArrayList<>();
        Set<String> seenParcels = new HashSet<>();

        long deliveredCount = 0;
        long pendingCount = 0;
        long failedCount = 0;
        BigDecimal expectedTotal = BigDecimal.ZERO;
        BigDecimal outstandingTotal = BigDecimal.ZERO;

        for (Parcel p : allParcels) {
            if (p.getParcelNo() == null || !seenParcels.add(p.getParcelNo())) {
                continue;
            }
            if (isExcludedFromDeliveryQueue(p.getStatus())) {
                continue;
            }
            if (!matchesDateScope(p, targetDate, isToday, attemptsByDateParcel.containsKey(p.getParcelNo()))) {
                continue;
            }
            if (isStaff && !isParcelAssignedToStaff(p, actor, myStaffName, dateAssignment)) {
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
            } else if (effectiveStatus == ParcelStatus.FAILED || effectiveStatus == ParcelStatus.RETURN_REJECTED) {
                failedCount++;
            } else {
                pendingCount++;
            }

            expectedTotal = expectedTotal.add(expected);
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
                    p.getDeliveryBoy() != null && !p.getDeliveryBoy().isBlank() ? p.getDeliveryBoy() : effectiveDriverName,
                    history.size(),
                    history,
                    resolveBookedBy(p),
                    p.getRescheduleCount() != null ? p.getRescheduleCount() : 0,
                    p.getReturnReason(),
                    p.getReturnRequestedBy(),
                    p.getReturnRejectionReason()
            ));
        }

        BigDecimal grossCollectedOnDate = paymentRepository.findAllByOrderByCollectedAtDescIdDesc().stream()
                .filter(tx -> isSuccessfulTxStatus(tx.getPaymentStatus()))
                .filter(tx -> tx.getCollectedAt() != null && targetDate.equals(tx.getCollectedAt().toLocalDate()))
                .filter(tx -> !isStaff || (actor.id() != null && actor.id().equals(tx.getCollectedByUserId()))
                        || (tx.getCollectedByName() != null && tx.getCollectedByName().equalsIgnoreCase(myStaffName)))
                .map(tx -> safe(tx.getAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal refundsOnDate = isStaff ? BigDecimal.ZERO : refundRepository.findAllByOrderByCreatedAtDescIdDesc().stream()
                .filter(r -> r.getCreatedAt() != null && targetDate.equals(r.getCreatedAt().toLocalDate()))
                .map(r -> safe(r.getRefundAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal netCollectedOnDate = grossCollectedOnDate.subtract(refundsOnDate).max(BigDecimal.ZERO);

        items.sort(Comparator.comparing(DailyDeliveryParcelItem::deliveryStatus, (a, b) -> statusPriority(a) - statusPriority(b))
                .thenComparing(DailyDeliveryParcelItem::parcelNo));

        String assignmentMessage = null;
        if (isStaff && items.isEmpty()) {
            assignmentMessage = dateAssignment == null
                    ? "No deliveries are assigned for " + targetDate + ". Ask Admin to assign today's deliveries."
                    : "No eligible deliveries assigned to you for " + targetDate + ".";
        }

        return new DailyDeliverySummaryResponse(
                targetDate,
                effectiveDriverId,
                effectiveDriverName,
                items.size(),
                deliveredCount,
                pendingCount,
                failedCount,
                expectedTotal,
                netCollectedOnDate,
                outstandingTotal,
                items,
                effectiveDriverUserId,
                !isStaff || (dateAssignment != null && isAssignedUser(dateAssignment.getStaffUserId(), dateAssignment.getStaffName(), actor, myStaffName)) || !items.isEmpty(),
                assignmentMessage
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

        String idemKey = normalizeBlank(req.idempotencyKey());
        if (idemKey != null) {
            Optional<PaymentTransaction> existingTx = paymentRepository.findByIdempotencyKey(idemKey);
            if (existingTx.isPresent()) {
                Parcel alreadyProcessed = findParcelOrThrow(existingTx.get().getParcelNo());
                return toParcelItem(alreadyProcessed, getParcelAttempts(alreadyProcessed.getParcelNo()));
            }
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() == ParcelStatus.DELIVERED) {
            throw new BadRequestException("Parcel " + parcel.getParcelNo() + " is already delivered. Use Collect Payment if balance remains.");
        }
        if (parcel.getStatus() == ParcelStatus.CANCELLED || parcel.getStatus() == ParcelStatus.RETURNED
                || parcel.getStatus() == ParcelStatus.RETURN_REQUESTED || parcel.getStatus() == ParcelStatus.RETURN_APPROVED
                || parcel.getStatus() == ParcelStatus.RETURN_IN_TRANSIT || parcel.getStatus() == ParcelStatus.RETURNED_TO_SENDER) {
            throw new BadRequestException("Cannot confirm delivery on parcel in status (" + parcel.getStatus() + ").");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        StaffProfile driver = resolveSingleDriver();
        LocalDateTime now = LocalDateTime.now().withNano(0);
        LocalDate deliveryDate = req.deliveryDate() != null ? req.deliveryDate() : LocalDate.now();
        DailyStaffAssignment dateAssign = dailyAssignmentRepository
                .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(deliveryDate)
                .orElse(null);

        if (actor != null && "STAFF".equalsIgnoreCase(actor.role())) {
            String myStaffName = driver != null ? driver.getName() : actor.fullName();
            if (!isParcelAssignedToStaff(parcel, actor, myStaffName, dateAssign)) {
                throw new ForbiddenException("Access denied: delivery " + parcel.getParcelNo() + " is not assigned to you.");
            }
        }

        BigDecimal totalExpected = safe(parcel.getAmount());
        BigDecimal alreadyPaid = resolvePaidAmount(parcel);
        BigDecimal remainingAllowed = totalExpected.subtract(alreadyPaid).max(BigDecimal.ZERO);

        if (req.status() == ParcelStatus.DELIVERED) {
            BigDecimal collectedNow = req.collectedAmount() != null
                    ? req.collectedAmount()
                    : (parcel.getPaymentType() == PaymentType.ACCOUNT ? BigDecimal.ZERO : remainingAllowed);

            if (parcel.getPaymentType() == PaymentType.ACCOUNT && collectedNow.compareTo(BigDecimal.ZERO) > 0) {
                throw new ForbiddenException("Delivery staff cannot collect ACCOUNT payments. Shop accounts are settled by office/Admin.");
            }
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
                tx.setRefundedAmount(BigDecimal.ZERO);
                tx.setPaymentMode(method);
                tx.setPaymentStatus("SUCCESS");
                tx.setIdempotencyKey(idemKey);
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
            if (newTotalPaid.compareTo(BigDecimal.ZERO) > 0 && newTotalPaid.compareTo(totalExpected) < 0
                    && parcel.getPaymentType() != PaymentType.ACCOUNT) {
                parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
            }
            ParcelStatus prevStatus = parcel.getStatus();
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
                    "Delivered " + parcel.getParcelNo() + " by " + parcel.getDeliveryBoy() + ", collected ₹" + collectedNow + " (" + colStatus + ")",
                    "status=" + prevStatus + ", paid=" + alreadyPaid,
                    "status=DELIVERED, paid=" + newTotalPaid + ", collectionStatus=" + colStatus);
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

            ParcelStatus prevStatus = parcel.getStatus();
            LocalDate rescheduledDate = deliveryDate.plusDays(1);
            parcel.setStatus(ParcelStatus.FAILED);
            parcel.setFailureReason(fullReason);
            parcel.setScheduledDeliveryDate(rescheduledDate);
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

            appendStatusHistory(parcel.getParcelNo(), ParcelStatus.FAILED,
                    "Delivery failed (" + fullReason + "); rescheduled to " + rescheduledDate, parcel.getArea(), actor);
            auditService.record("DELIVERY_FAILED", "PARCEL", parcel.getParcelNo(),
                    "Attempt failed for " + parcel.getParcelNo() + ": " + fullReason + " (rescheduled to " + rescheduledDate + ")",
                    "status=" + prevStatus,
                    "status=FAILED, rescheduledDate=" + rescheduledDate);
            notificationService.notifyRole("ADMIN", parcel.getParcelNo(), "Delivery Failed",
                    parcel.getParcelNo() + " failed (" + reason + ") and rescheduled to " + rescheduledDate + ".", "WARNING");
            notifyCustomer(parcel, "Delivery Attempt Failed", "Attempt for parcel " + parcel.getParcelNo() + " failed: " + reason + ". Rescheduled to " + rescheduledDate + ".");
        }

        return toParcelItem(parcel, getParcelAttempts(parcel.getParcelNo()));
    }

    @Transactional(readOnly = true)
    public CollectionReportResponse getCollectionReport(LocalDate date) {
        return getCollectionReport(date, "payment");
    }

    @Transactional(readOnly = true)
    public CollectionReportResponse getCollectionReport(LocalDate date, String dateBy) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        String modeFilter = dateBy != null && dateBy.equalsIgnoreCase("delivery") ? "delivery" : "payment";
        DailyDeliverySummaryResponse daily = getDailyDeliveries(targetDate);
        StaffProfile driver = resolveSingleDriver();

        Set<String> deliveryQueueParcels = new HashSet<>();
        for (DailyDeliveryParcelItem item : daily.parcels()) {
            deliveryQueueParcels.add(item.parcelNo());
        }

        BigDecimal cashCol = BigDecimal.ZERO;
        BigDecimal upiCol = BigDecimal.ZERO;
        BigDecimal cardCol = BigDecimal.ZERO;
        BigDecimal otherCol = BigDecimal.ZERO;
        Set<Long> matchedPaymentIds = new HashSet<>();

        for (PaymentTransaction tx : paymentRepository.findAll()) {
            if (!isSuccessfulTxStatus(tx.getPaymentStatus())) {
                continue;
            }
            if ("delivery".equals(modeFilter)) {
                if (!deliveryQueueParcels.contains(tx.getParcelNo())) {
                    continue;
                }
            } else {
                if (tx.getCollectedAt() == null || !targetDate.equals(tx.getCollectedAt().toLocalDate())) {
                    continue;
                }
            }
            matchedPaymentIds.add(tx.getId());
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

        BigDecimal grossCollection = cashCol.add(upiCol).add(cardCol).add(otherCol);

        BigDecimal refundAmount = BigDecimal.ZERO;
        for (PaymentRefund refund : refundRepository.findAllByOrderByCreatedAtDescIdDesc()) {
            if ("delivery".equals(modeFilter)) {
                if (matchedPaymentIds.contains(refund.getPaymentId())) {
                    refundAmount = refundAmount.add(safe(refund.getRefundAmount()));
                }
            } else {
                if (refund.getCreatedAt() != null && targetDate.equals(refund.getCreatedAt().toLocalDate())) {
                    refundAmount = refundAmount.add(safe(refund.getRefundAmount()));
                }
            }
        }

        BigDecimal netCollection = grossCollection.subtract(refundAmount);

        List<HandoverResponse> handovers = handoverRepository
                .findByHandoverDateOrderByHandoverTimestampDescIdDesc(targetDate)
                .stream()
                .map(DeliveryConfirmationService::toHandoverDto)
                .toList();

        BigDecimal verifiedHandedOver = handovers.stream()
                .filter(h -> "VERIFIED".equalsIgnoreCase(h.status()))
                .map(HandoverResponse::amountHandover)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal unverifiedHandedOver = handovers.stream()
                .filter(h -> h.status() == null || "UNVERIFIED".equalsIgnoreCase(h.status()))
                .map(HandoverResponse::amountHandover)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal disputedHandedOver = handovers.stream()
                .filter(h -> "DISPUTED".equalsIgnoreCase(h.status()))
                .map(HandoverResponse::amountHandover)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal amountHandedOver = verifiedHandedOver.add(unverifiedHandedOver);
        BigDecimal driverRemainingBalance = cashCol.subtract(amountHandedOver);
        BigDecimal verifiedRemainingCash = cashCol.subtract(verifiedHandedOver);

        return new CollectionReportResponse(
                targetDate,
                modeFilter,
                driver.getId(),
                driver.getName(),
                daily.expectedCollectionTotal(),
                grossCollection,
                refundAmount,
                netCollection,
                netCollection,
                daily.outstandingAmount(),
                cashCol,
                upiCol,
                cardCol,
                otherCol,
                amountHandedOver,
                verifiedHandedOver,
                unverifiedHandedOver,
                disputedHandedOver,
                driverRemainingBalance,
                verifiedRemainingCash,
                handovers
        );
    }

    @Transactional
    public synchronized CollectionReportResponse recordHandover(HandoverRequest req) {
        if (req == null || req.amountHandover() == null || req.amountHandover().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Handover amount must be greater than 0.");
        }
        String idemKey = normalizeBlank(req.idempotencyKey());
        if (idemKey != null) {
            Optional<DriverHandover> existing = handoverRepository.findByIdempotencyKey(idemKey);
            if (existing.isPresent()) {
                return getCollectionReport(existing.get().getHandoverDate(), "payment");
            }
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
        dh.setStatus("UNVERIFIED");
        dh.setIdempotencyKey(idemKey);
        dh.setNotes(normalizeBlank(req.notes()) != null ? normalizeBlank(req.notes()) : "Office cash handover");
        dh.setRecordedByUserId(actor != null ? actor.id() : null);
        dh.setRecordedByName(actor != null ? actor.fullName() : "Staff");
        dh.setHandoverTimestamp(now);
        handoverRepository.save(dh);

        auditService.record("DRIVER_HANDOVER", "HANDOVER", dh.getHandoverRef(),
                "Recorded ₹" + req.amountHandover() + " handed over by " + driver.getName() + " for " + targetDate,
                null,
                "amount=" + req.amountHandover() + ", status=UNVERIFIED");
        notificationService.notifyRole("ADMIN", null, "Driver Cash Handover",
                driver.getName() + " handed over ₹" + req.amountHandover() + " for " + targetDate + " (awaiting verification).", "PAYMENT");

        return getCollectionReport(targetDate, "payment");
    }

    @Transactional
    public HandoverResponse verifyHandover(Long handoverId, VerifyHandoverRequest req) {
        if (req == null || normalizeBlank(req.status()) == null) {
            throw new BadRequestException("Verification status (VERIFIED, DISPUTED, or UNVERIFIED) is required.");
        }
        String nextStatus = req.status().trim().toUpperCase(Locale.ROOT);
        if (!Set.of("VERIFIED", "DISPUTED", "UNVERIFIED").contains(nextStatus)) {
            throw new BadRequestException("Invalid handover status '" + nextStatus + "'. Allowed: VERIFIED, DISPUTED, UNVERIFIED.");
        }

        DriverHandover dh = handoverRepository.findById(handoverId)
                .orElseThrow(() -> new ResourceNotFoundException("Handover record not found: " + handoverId));
        String prevStatus = dh.getStatus();
        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);

        dh.setStatus(nextStatus);
        dh.setVerifiedByUserId(actor != null ? actor.id() : null);
        dh.setVerifiedByName(actor != null ? actor.fullName() : "Admin");
        dh.setVerifiedAt(now);
        dh.setVerificationNotes(normalizeBlank(req.notes()));
        DriverHandover saved = handoverRepository.save(dh);

        auditService.record("HANDOVER_VERIFICATION", "HANDOVER", saved.getHandoverRef(),
                "Marked handover " + saved.getHandoverRef() + " (Rs." + saved.getAmountHandover() + ") as " + nextStatus,
                prevStatus,
                nextStatus);

        return toHandoverDto(saved);
    }

    private DailyDeliveryParcelItem toParcelItem(Parcel parcel, List<AttemptResponse> attempts) {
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
                attempts,
                resolveBookedBy(parcel),
                parcel.getRescheduleCount() != null ? parcel.getRescheduleCount() : 0,
                parcel.getReturnReason(),
                parcel.getReturnRequestedBy(),
                parcel.getReturnRejectionReason()
        );
    }

    private static boolean isExcludedFromDeliveryQueue(ParcelStatus status) {
        return status == ParcelStatus.CANCELLED
                || status == ParcelStatus.RETURN_REQUESTED
                || status == ParcelStatus.RETURN_APPROVED
                || status == ParcelStatus.RETURN_IN_TRANSIT
                || status == ParcelStatus.RETURNED_TO_SENDER
                || status == ParcelStatus.RETURNED;
    }

    private static boolean isAssignedUser(Long targetUserId, String targetName, AuthUserResponse actor, String myStaffName) {
        if (actor == null) return false;
        if (actor.id() != null && targetUserId != null && actor.id().equals(targetUserId)) {
            return true;
        }
        return myStaffName != null && targetName != null && targetName.equalsIgnoreCase(myStaffName);
    }

    private static boolean isParcelAssignedToStaff(Parcel p, AuthUserResponse actor, String myStaffName, DailyStaffAssignment dateAssign) {
        if (dateAssign != null) {
            return isAssignedUser(dateAssign.getStaffUserId(), dateAssign.getStaffName(), actor, myStaffName);
        }
        return isAssignedUser(p.getAssignedStaffUserId(), p.getDeliveryBoy(), actor, myStaffName);
    }

    private static String resolveBookedBy(Parcel p) {
        if (p.getBookedByName() != null && !p.getBookedByName().isBlank()) {
            return p.getBookedByName();
        }
        return p.getBroughtBy() != null && !p.getBroughtBy().isBlank() ? p.getBroughtBy() : "System";
    }

    private static boolean isSuccessfulTxStatus(String status) {
        return "SUCCESS".equalsIgnoreCase(status)
                || "PARTIALLY_REFUNDED".equalsIgnoreCase(status)
                || "REFUNDED".equalsIgnoreCase(status);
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
            case FAILED, RETURN_REJECTED -> 0;
            case OUT -> 1;
            case IN_TRANSIT -> 2;
            case PICKED_UP -> 3;
            case BOOKED -> 4;
            case DELIVERED -> 5;
            case RETURN_REQUESTED, RETURN_APPROVED, RETURN_IN_TRANSIT, RETURNED_TO_SENDER, RETURNED -> 6;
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
                dh.getStatus() != null ? dh.getStatus() : "UNVERIFIED",
                dh.getNotes(),
                dh.getRecordedByName(),
                dh.getVerifiedByName(),
                dh.getVerifiedAt(),
                dh.getVerificationNotes(),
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
