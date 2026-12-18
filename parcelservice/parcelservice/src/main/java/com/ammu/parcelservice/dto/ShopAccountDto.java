package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs for Shop ACCOUNT credit ledger, bulk/partial shop payment allocation, and shop statements.
 */
public final class ShopAccountDto {

    private ShopAccountDto() {
    }

    public record ShopPaymentRequest(
            Long shopId,
            String shopName,
            BigDecimal amount,
            PaymentMode paymentMode,
            List<String> parcelNos,
            String notes,
            String idempotencyKey
    ) {
    }

    public record ShopAccountSummaryResponse(
            Long shopId,
            String shopName,
            String area,
            String phone,
            boolean active,
            long totalBookings,
            long accountParcelCount,
            BigDecimal totalAccountAmount,
            BigDecimal totalPaidAmount,
            BigDecimal outstandingBalance
    ) {
    }

    public record ShopAccountParcelItem(
            String parcelNo,
            String trackingNumber,
            String area,
            Integer boxCount,
            BigDecimal amount,
            BigDecimal paidAmount,
            BigDecimal outstandingAmount,
            CollectionStatus collectionStatus,
            ParcelStatus status,
            LocalDateTime bookedDate
    ) {
    }

    public record ShopAllocationItem(
            String parcelNo,
            BigDecimal allocatedAmount
    ) {
    }

    public record ShopPaymentHistoryItem(
            Long id,
            String paymentRef,
            Long shopId,
            String shopName,
            BigDecimal amount,
            PaymentMode paymentMode,
            String notes,
            String recordedByName,
            LocalDateTime paidAt,
            List<ShopAllocationItem> allocations
    ) {
    }

    public record ShopStatementResponse(
            ShopAccountSummaryResponse summary,
            List<ShopAccountParcelItem> accountParcels,
            List<ShopPaymentHistoryItem> payments
    ) {
    }
}
