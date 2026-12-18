package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.CollectPaymentRequest;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.PaymentTransactionResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.RefundResponse;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentRefund;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ForbiddenException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.PaymentRefundRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * Payment ledger workflow supporting full/partial collections, idempotent duplicate prevention,
 * and immutable partial/full refund tracking.
 */
@Service
public class PaymentService {

    private final PaymentTransactionRepository paymentRepository;
    private final PaymentRefundRepository refundRepository;
    private final ParcelRepository parcelRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public PaymentService(
            PaymentTransactionRepository paymentRepository,
            PaymentRefundRepository refundRepository,
            ParcelRepository parcelRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.parcelRepository = parcelRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<PaymentTransactionResponse> listPayments(LocalDate from, LocalDate to, PaymentMode mode, String search) {
        String q = search != null && !search.isBlank() ? search.trim().toLowerCase(Locale.ROOT) : null;
        return paymentRepository.findAllByOrderByCollectedAtDescIdDesc().stream()
                .filter(tx -> {
                    LocalDate day = tx.getCollectedAt().toLocalDate();
                    if (from != null && day.isBefore(from)) return false;
                    if (to != null && day.isAfter(to)) return false;
                    if (mode != null && tx.getPaymentMode() != mode) return false;
                    if (q != null) {
                        boolean match = tx.getParcelNo().toLowerCase(Locale.ROOT).contains(q)
                                || tx.getPaymentRef().toLowerCase(Locale.ROOT).contains(q)
                                || (tx.getCollectedByName() != null && tx.getCollectedByName().toLowerCase(Locale.ROOT).contains(q));
                        if (!match) return false;
                    }
                    return true;
                })
                .map(PaymentService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentTransactionResponse> listForParcel(String parcelNo) {
        return paymentRepository.findByParcelNoOrderByCollectedAtDescIdDesc(parcelNo.toUpperCase(Locale.ROOT))
                .stream()
                .map(PaymentService::toDto)
                .toList();
    }

    @Transactional
    public synchronized PaymentTransactionResponse collectPayment(String parcelNoOrTracking, CollectPaymentRequest req) {
        String idemKey = req != null && req.idempotencyKey() != null && !req.idempotencyKey().isBlank()
                ? req.idempotencyKey().trim()
                : null;
        if (idemKey != null) {
            Optional<PaymentTransaction> existing = paymentRepository.findByIdempotencyKey(idemKey);
            if (existing.isPresent()) {
                return toDto(existing.get());
            }
        }

        Parcel parcel = parcelRepository.findByParcelNoIgnoreCaseOrTrackingNumberIgnoreCase(parcelNoOrTracking.trim(), parcelNoOrTracking.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Parcel not found: " + parcelNoOrTracking));

        if (parcel.getStatus() == ParcelStatus.CANCELLED) {
            throw new BadRequestException("Cannot collect payment for a cancelled parcel.");
        }
        if (parcel.getPaymentType() == PaymentType.ACCOUNT && AuthContextHolder.isStaff()) {
            throw new ForbiddenException("Delivery staff cannot collect ACCOUNT payments. Shop settlements are handled by office/Admin.");
        }

        BigDecimal total = parcel.getAmount() != null ? parcel.getAmount() : BigDecimal.ZERO;
        BigDecimal paid = parcel.getPaidAmount() != null
                ? parcel.getPaidAmount()
                : (parcel.getPaymentType() == PaymentType.PAID ? total : BigDecimal.ZERO);
        BigDecimal remaining = total.subtract(paid).max(BigDecimal.ZERO);

        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment already collected in full for parcel " + parcel.getParcelNo() + ".");
        }

        if (req == null || req.paymentMode() == null) {
            throw new BadRequestException("Payment mode (CASH, UPI, CARD, BANK_TRANSFER, OTHER) is required.");
        }

        BigDecimal collectAmount = req.amount() != null ? req.amount() : remaining;
        if (collectAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Collection amount must be greater than 0.");
        }
        if (collectAmount.compareTo(remaining) > 0) {
            throw new BadRequestException("Collection amount (" + collectAmount + ") exceeds remaining balance (" + remaining + ").");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);

        PaymentTransaction tx = new PaymentTransaction();
        tx.setPaymentRef("PAY-" + parcel.getParcelNo() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
        tx.setParcelNo(parcel.getParcelNo());
        tx.setAmount(collectAmount);
        tx.setRefundedAmount(BigDecimal.ZERO);
        tx.setPaymentMode(req.paymentMode());
        tx.setPaymentStatus("SUCCESS");
        tx.setIdempotencyKey(idemKey);
        tx.setCollectedByUserId(actor != null ? actor.id() : null);
        tx.setCollectedByName(actor != null ? actor.fullName() : "Staff");
        tx.setNotes(req.notes() != null && !req.notes().isBlank() ? req.notes().trim() : "Payment collection");
        tx.setCollectedAt(now);
        PaymentTransaction saved = paymentRepository.save(tx);

        BigDecimal updatedPaid = paid.add(collectAmount);
        parcel.setPaidAmount(updatedPaid);
        parcel.setPaymentMode(req.paymentMode());
        if (updatedPaid.compareTo(total) >= 0) {
            parcel.setCollectionStatus(CollectionStatus.FULLY_COLLECTED);
            if (parcel.getPaymentType() != PaymentType.TOPAY && parcel.getPaymentType() != PaymentType.ACCOUNT) {
                parcel.setPaymentType(PaymentType.PAID);
            }
        } else {
            parcel.setCollectionStatus(CollectionStatus.PARTIALLY_COLLECTED);
            if (parcel.getPaymentType() != PaymentType.ACCOUNT) {
                parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
            }
        }
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        auditService.record(
                "PAYMENT_COLLECTED",
                "PAYMENT",
                saved.getPaymentRef(),
                "Collected Rs." + collectAmount + " via " + req.paymentMode() + " for " + parcel.getParcelNo(),
                "paidAmount=" + paid,
                "paidAmount=" + updatedPaid
        );
        notificationService.notifyRole(
                "ADMIN",
                parcel.getParcelNo(),
                "Payment Collected",
                "Rs." + collectAmount + " collected via " + req.paymentMode() + " for " + parcel.getParcelNo(),
                "PAYMENT"
        );

        return toDto(saved);
    }

    @Transactional
    public PaymentTransactionResponse refundPayment(Long paymentId, String notes) {
        return refundPayment(paymentId, null, notes, null);
    }

    @Transactional
    public synchronized PaymentTransactionResponse refundPayment(Long paymentId, BigDecimal requestedAmount, String reason, String idempotencyKey) {
        PaymentTransaction tx = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found: " + paymentId));

        if (!"SUCCESS".equalsIgnoreCase(tx.getPaymentStatus()) && !"PARTIALLY_REFUNDED".equalsIgnoreCase(tx.getPaymentStatus())) {
            throw new BadRequestException("Payment " + tx.getPaymentRef() + " is already fully refunded or not refundable.");
        }

        BigDecimal alreadyRefunded = tx.getRefundedAmount() != null ? tx.getRefundedAmount() : BigDecimal.ZERO;
        BigDecimal refundable = tx.getAmount().subtract(alreadyRefunded).max(BigDecimal.ZERO);
        if (refundable.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("No refundable amount remaining on payment " + tx.getPaymentRef() + ".");
        }

        BigDecimal refundAmount = requestedAmount != null ? requestedAmount : refundable;
        if (refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Refund amount must be greater than 0.");
        }
        if (refundAmount.compareTo(refundable) > 0) {
            throw new BadRequestException("Refund amount (" + refundAmount + ") exceeds refundable balance (" + refundable + ").");
        }

        String cleanReason = reason != null && !reason.isBlank() ? reason.trim() : "Admin refund";
        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);

        String prevTxStatus = tx.getPaymentStatus();
        BigDecimal nextRefundedTotal = alreadyRefunded.add(refundAmount);
        String nextTxStatus = nextRefundedTotal.compareTo(tx.getAmount()) >= 0 ? "REFUNDED" : "PARTIALLY_REFUNDED";

        tx.setRefundedAmount(nextRefundedTotal);
        tx.setPaymentStatus(nextTxStatus);
        PaymentTransaction savedTx = paymentRepository.save(tx);

        PaymentRefund refund = new PaymentRefund();
        refund.setRefundRef("RFD-" + tx.getParcelNo() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
        refund.setPaymentId(tx.getId());
        refund.setParcelNo(tx.getParcelNo());
        refund.setRefundAmount(refundAmount);
        refund.setReason(cleanReason);
        refund.setRefundedByUserId(actor != null ? actor.id() : null);
        refund.setRefundedByName(actor != null ? actor.fullName() : "Admin");
        refund.setCreatedAt(now);
        refundRepository.save(refund);

        parcelRepository.findById(tx.getParcelNo()).ifPresent(parcel -> {
            BigDecimal currentPaid = parcel.getPaidAmount() != null ? parcel.getPaidAmount() : BigDecimal.ZERO;
            BigDecimal nextPaid = currentPaid.subtract(refundAmount).max(BigDecimal.ZERO);
            BigDecimal expected = parcel.getAmount() != null ? parcel.getAmount() : BigDecimal.ZERO;

            parcel.setPaidAmount(nextPaid);
            if (nextPaid.compareTo(BigDecimal.ZERO) == 0) {
                parcel.setCollectionStatus(CollectionStatus.NOT_COLLECTED);
                if (parcel.getPaymentType() == PaymentType.PAID) {
                    parcel.setPaymentType(PaymentType.REFUNDED);
                }
            } else if (nextPaid.compareTo(expected) < 0) {
                parcel.setCollectionStatus(CollectionStatus.PARTIALLY_COLLECTED);
                if (parcel.getPaymentType() == PaymentType.PAID) {
                    parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
                }
            } else {
                parcel.setCollectionStatus(CollectionStatus.FULLY_COLLECTED);
            }
            parcel.setUpdatedAt(now);
            parcelRepository.save(parcel);
        });

        auditService.record(
                "PAYMENT_REFUNDED",
                "PAYMENT",
                tx.getPaymentRef(),
                "Refunded Rs." + refundAmount + " for " + tx.getParcelNo() + " (" + cleanReason + ")",
                "refunded=" + alreadyRefunded + ", status=" + prevTxStatus,
                "refunded=" + nextRefundedTotal + ", status=" + nextTxStatus
        );
        return toDto(savedTx);
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> listRefunds(LocalDate from, LocalDate to) {
        return refundRepository.findAllByOrderByCreatedAtDescIdDesc().stream()
                .filter(r -> {
                    LocalDate day = r.getCreatedAt() != null ? r.getCreatedAt().toLocalDate() : null;
                    if (from != null && (day == null || day.isBefore(from))) return false;
                    if (to != null && (day == null || day.isAfter(to))) return false;
                    return true;
                })
                .map(r -> {
                    PaymentTransaction tx = paymentRepository.findById(r.getPaymentId()).orElse(null);
                    return new RefundResponse(
                            r.getId(),
                            r.getRefundRef(),
                            r.getPaymentId(),
                            tx != null ? tx.getPaymentRef() : ("PAY-" + r.getPaymentId()),
                            r.getParcelNo(),
                            r.getRefundAmount(),
                            r.getReason(),
                            tx != null ? tx.getPaymentStatus() : "REFUNDED",
                            r.getRefundedByName(),
                            r.getCreatedAt()
                    );
                })
                .toList();
    }

    public static PaymentTransactionResponse toDto(PaymentTransaction tx) {
        BigDecimal gross = tx.getAmount() != null ? tx.getAmount() : BigDecimal.ZERO;
        BigDecimal refunded = tx.getRefundedAmount() != null ? tx.getRefundedAmount() : BigDecimal.ZERO;
        BigDecimal net = gross.subtract(refunded).max(BigDecimal.ZERO);
        return new PaymentTransactionResponse(
                tx.getId(),
                tx.getPaymentRef(),
                tx.getParcelNo(),
                gross,
                refunded,
                net,
                tx.getPaymentMode(),
                tx.getPaymentStatus(),
                tx.getCollectedByName(),
                tx.getNotes(),
                tx.getIdempotencyKey(),
                tx.getCollectedAt()
        );
    }
}
