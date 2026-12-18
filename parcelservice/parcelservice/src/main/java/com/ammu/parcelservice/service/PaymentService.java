package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.CollectPaymentRequest;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.PaymentTransactionResponse;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Payment ledger workflow supporting full/partial collections, duplicate-payment prevention, and refunds.
 */
@Service
public class PaymentService {

    private final PaymentTransactionRepository paymentRepository;
    private final ParcelRepository parcelRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public PaymentService(
            PaymentTransactionRepository paymentRepository,
            ParcelRepository parcelRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.paymentRepository = paymentRepository;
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
        Parcel parcel = parcelRepository.findByParcelNoIgnoreCaseOrTrackingNumberIgnoreCase(parcelNoOrTracking.trim(), parcelNoOrTracking.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Parcel not found: " + parcelNoOrTracking));

        if (parcel.getStatus() == ParcelStatus.CANCELLED) {
            throw new BadRequestException("Cannot collect payment for a cancelled parcel.");
        }
        if (parcel.getPaymentType() == PaymentType.REFUNDED) {
            throw new BadRequestException("This parcel has already been marked REFUNDED.");
        }

        BigDecimal total = parcel.getAmount() != null ? parcel.getAmount() : BigDecimal.ZERO;
        BigDecimal paid = parcel.getPaidAmount() != null
                ? parcel.getPaidAmount()
                : (parcel.getPaymentType() == PaymentType.PAID ? total : BigDecimal.ZERO);
        BigDecimal remaining = total.subtract(paid);

        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment already collected in full for parcel " + parcel.getParcelNo() + ".");
        }

        if (req == null || req.paymentMode() == null) {
            throw new BadRequestException("Payment mode (CASH, UPI, BANK_TRANSFER, OTHER) is required.");
        }

        BigDecimal collectAmount = req.amount() != null ? req.amount() : remaining;
        if (collectAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Collection amount must be greater than 0.");
        }
        if (collectAmount.compareTo(remaining) > 0) {
            throw new BadRequestException("Collection amount (" + collectAmount + ") exceeds remaining balance (" + remaining + ").");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now();

        PaymentTransaction tx = new PaymentTransaction();
        tx.setPaymentRef("PAY-" + parcel.getParcelNo() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
        tx.setParcelNo(parcel.getParcelNo());
        tx.setAmount(collectAmount);
        tx.setPaymentMode(req.paymentMode());
        tx.setPaymentStatus("SUCCESS");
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
            if (parcel.getPaymentType() != PaymentType.TOPAY) {
                parcel.setPaymentType(PaymentType.PAID);
            }
        } else {
            parcel.setCollectionStatus(CollectionStatus.PARTIALLY_COLLECTED);
            parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
        }
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        auditService.record(
                "PAYMENT_COLLECTED",
                "PAYMENT",
                saved.getPaymentRef(),
                "Collected " + collectAmount + " via " + req.paymentMode() + " for " + parcel.getParcelNo()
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
        PaymentTransaction tx = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found: " + paymentId));
        if ("REFUNDED".equalsIgnoreCase(tx.getPaymentStatus())) {
            throw new BadRequestException("Payment " + tx.getPaymentRef() + " is already refunded.");
        }

        tx.setPaymentStatus("REFUNDED");
        if (notes != null && !notes.isBlank()) {
            tx.setNotes("Refunded: " + notes.trim());
        }
        PaymentTransaction saved = paymentRepository.save(tx);

        parcelRepository.findById(tx.getParcelNo()).ifPresent(parcel -> {
            BigDecimal currentPaid = parcel.getPaidAmount() != null ? parcel.getPaidAmount() : BigDecimal.ZERO;
            BigDecimal nextPaid = currentPaid.subtract(tx.getAmount()).max(BigDecimal.ZERO);
            parcel.setPaidAmount(nextPaid);
            if (nextPaid.compareTo(BigDecimal.ZERO) == 0) {
                parcel.setPaymentType(PaymentType.REFUNDED);
            } else {
                parcel.setPaymentType(PaymentType.PARTIALLY_PAID);
            }
            parcel.setUpdatedAt(LocalDateTime.now());
            parcelRepository.save(parcel);
        });

        auditService.record("PAYMENT_REFUNDED", "PAYMENT", tx.getPaymentRef(), "Refunded " + tx.getAmount() + " for " + tx.getParcelNo());
        return toDto(saved);
    }

    public static PaymentTransactionResponse toDto(PaymentTransaction tx) {
        return new PaymentTransactionResponse(
                tx.getId(),
                tx.getPaymentRef(),
                tx.getParcelNo(),
                tx.getAmount(),
                tx.getPaymentMode(),
                tx.getPaymentStatus(),
                tx.getCollectedByName(),
                tx.getNotes(),
                tx.getCollectedAt()
        );
    }
}
