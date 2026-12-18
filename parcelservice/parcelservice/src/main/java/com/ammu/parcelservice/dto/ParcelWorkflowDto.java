package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.CompanySettings;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentType;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Extended DTOs for tracking history, parcel editing/cancellation, payments, and receipts.
 */
public final class ParcelWorkflowDto {

    private ParcelWorkflowDto() {
    }

    public record UpdateParcelRequest(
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
            String deliveryBoy
    ) {
    }

    public record CancelParcelRequest(
            String reason
    ) {
    }

    public record CollectPaymentRequest(
            BigDecimal amount,
            PaymentMode paymentMode,
            String notes,
            String idempotencyKey
    ) {
    }

    public record RefundPaymentRequest(
            BigDecimal refundAmount,
            String reason,
            String idempotencyKey
    ) {
    }

    public record RefundResponse(
            Long id,
            String refundRef,
            Long paymentId,
            String paymentRef,
            String parcelNo,
            BigDecimal refundAmount,
            String reason,
            String paymentStatusAfter,
            String refundedByName,
            LocalDateTime createdAt
    ) {
    }

    public record StatusHistoryResponse(
            Long id,
            String parcelNo,
            ParcelStatus status,
            String remarks,
            String location,
            String updatedByName,
            LocalDateTime createdAt
    ) {
    }

    public record PaymentTransactionResponse(
            Long id,
            String paymentRef,
            String parcelNo,
            BigDecimal amount,
            BigDecimal refundedAmount,
            BigDecimal netAmount,
            PaymentMode paymentMode,
            String paymentStatus,
            String collectedByName,
            String notes,
            String idempotencyKey,
            LocalDateTime collectedAt
    ) {
    }

    public record ParcelDetailResponse(
            ParcelResponse parcel,
            List<StatusHistoryResponse> history,
            List<PaymentTransactionResponse> payments,
            String receiptNumber,
            CompanySettings companySettings
    ) {
    }

    public record PagedParcelsResponse(
            List<ParcelResponse> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {
    }
}
