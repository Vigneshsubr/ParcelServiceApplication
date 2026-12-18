package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * API response DTO representing a parcel record with backward-compatible core fields plus collection & delivery tracking metadata.
 */
public record ParcelResponse(
        String parcelNo,
        String shopName,
        String deliveryShop,
        String broughtBy,
        String senderPhone,
        String receiverAddr,
        String area,
        Integer boxCount,
        BigDecimal amount,
        PaymentType paymentType,
        PaymentMode paymentMode,
        ParcelStatus status,
        String deliveryBoy,
        LocalDateTime bookedDate,
        LocalDate deliveredDate,
        String photoUrl,
        String trackingNumber,
        Long customerId,
        Long areaId,
        BigDecimal unitPricePerBox,
        BigDecimal paidAmount,
        BigDecimal balanceAmount,
        String cancelledReason,
        LocalDateTime cancelledAt,
        String cancelledBy,
        String receiptNumber,
        CollectionStatus collectionStatus,
        LocalDate scheduledDeliveryDate,
        LocalDateTime deliveryTimestamp,
        String failureReason,
        String bookedBy,
        String assignedStaff,
        Long assignedStaffUserId,
        Integer rescheduleCount,
        String returnReason,
        String returnRequestedBy,
        LocalDateTime returnRequestedAt,
        String returnReviewedBy,
        LocalDateTime returnReviewedAt,
        String returnRejectionReason
) {
    public static ParcelResponse from(Parcel parcel) {
        return from(parcel, null);
    }

    public static ParcelResponse from(Parcel parcel, String receiptNumber) {
        BigDecimal total = parcel.getAmount() != null ? parcel.getAmount() : BigDecimal.ZERO;
        BigDecimal paid = parcel.getPaidAmount() != null
                ? parcel.getPaidAmount()
                : (parcel.getPaymentType() == PaymentType.PAID ? total : BigDecimal.ZERO);
        BigDecimal balance = total.subtract(paid);
        if (balance.compareTo(BigDecimal.ZERO) < 0 || parcel.getStatus() == ParcelStatus.CANCELLED) {
            balance = BigDecimal.ZERO;
        }
        CollectionStatus colStatus = parcel.getCollectionStatus();
        if (colStatus == null) {
            if (paid.compareTo(total) >= 0 && total.compareTo(BigDecimal.ZERO) > 0) {
                colStatus = CollectionStatus.FULLY_COLLECTED;
            } else if (paid.compareTo(BigDecimal.ZERO) > 0) {
                colStatus = CollectionStatus.PARTIALLY_COLLECTED;
            } else {
                colStatus = CollectionStatus.NOT_COLLECTED;
            }
        }
        return new ParcelResponse(
                parcel.getParcelNo(),
                parcel.getShopName(),
                parcel.getDeliveryShop(),
                parcel.getBroughtBy(),
                parcel.getSenderPhone(),
                parcel.getReceiverAddr(),
                parcel.getArea(),
                parcel.getBoxCount(),
                parcel.getAmount(),
                parcel.getPaymentType(),
                parcel.getPaymentMode(),
                parcel.getStatus(),
                parcel.getDeliveryBoy(),
                parcel.getBookedDate(),
                parcel.getDeliveredDate(),
                parcel.getPhotoUrl(),
                parcel.getTrackingNumber(),
                parcel.getCustomerId(),
                parcel.getAreaId(),
                parcel.getUnitPricePerBox(),
                paid,
                balance,
                parcel.getCancelledReason(),
                parcel.getCancelledAt(),
                parcel.getCancelledBy(),
                receiptNumber,
                colStatus,
                parcel.getScheduledDeliveryDate(),
                parcel.getDeliveryTimestamp(),
                parcel.getFailureReason(),
                parcel.getBookedByName() != null && !parcel.getBookedByName().isBlank()
                        ? parcel.getBookedByName()
                        : parcel.getBroughtBy(),
                parcel.getDeliveryBoy(),
                parcel.getAssignedStaffUserId(),
                parcel.getRescheduleCount() != null ? parcel.getRescheduleCount() : 0,
                parcel.getReturnReason(),
                parcel.getReturnRequestedBy(),
                parcel.getReturnRequestedAt(),
                parcel.getReturnReviewedBy(),
                parcel.getReturnReviewedAt(),
                parcel.getReturnRejectionReason()
        );
    }
}
