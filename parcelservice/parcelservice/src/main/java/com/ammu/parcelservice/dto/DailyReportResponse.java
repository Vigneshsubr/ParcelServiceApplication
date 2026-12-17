package com.ammu.parcelservice.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Aggregated daily parcel counts, cash per staff, UPI total, shop pending balances, and undelivered parcels.
 */
public record DailyReportResponse(
        LocalDate date,
        long totalCount,
        long bookedCount,
        long outCount,
        long deliveredCount,
        long returnedCount,
        BigDecimal cashTotal,
        BigDecimal upiTotal,
        BigDecimal shopPendingTotal,
        long undeliveredCount,
        List<StaffCashSummary> cashByStaff,
        List<ShopPendingSummary> shopPending,
        List<ParcelResponse> undelivered
) {
    public record StaffCashSummary(
            String deliveryBoy,
            long parcelCount,
            BigDecimal cashAmount
    ) {
    }

    public record ShopPendingSummary(
            String shopName,
            long parcelCount,
            BigDecimal pendingAmount
    ) {
    }
}
