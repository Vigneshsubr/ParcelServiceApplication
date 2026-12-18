package com.ammu.parcelservice.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Aggregated analytics payload for Admin, Staff, and Customer dashboards.
 */
public record DashboardReportResponse(
        LocalDate from,
        LocalDate to,
        long todaysBookings,
        long totalBookingsInRange,
        long deliveredCount,
        long pendingCount,
        long failedCount,
        BigDecimal grossCollection,
        BigDecimal totalRefunds,
        BigDecimal netCollection,
        BigDecimal collectedTotal,
        BigDecimal cashTotal,
        BigDecimal upiTotal,
        BigDecimal cardTotal,
        BigDecimal otherTotal,
        BigDecimal shopPendingTotal,
        BigDecimal verifiedCashHandedOver,
        BigDecimal unverifiedCashHandedOver,
        BigDecimal driverCashBalance,
        List<DailyCountPoint> last7DaysBookings,
        List<StatusSplitPoint> statusSplit,
        List<PaymentModePoint> cashVsUpi,
        List<AreaParcelPoint> areaWiseParcels,
        List<TopShopPoint> topShops,
        List<DailyReportResponse.StaffCashSummary> cashByStaff,
        List<DailyReportResponse.ShopPendingSummary> shopPending,
        long totalParcels,
        long totalCustomers,
        BigDecimal pendingPaymentsTotal,
        BigDecimal monthlyRevenue
) {
    public record DailyCountPoint(
            LocalDate date,
            String label,
            long count,
            BigDecimal amount
    ) {
    }

    public record StatusSplitPoint(
            String status,
            long count
    ) {
    }

    public record PaymentModePoint(
            String mode,
            BigDecimal amount
    ) {
    }

    public record AreaParcelPoint(
            String area,
            long count,
            BigDecimal amount
    ) {
    }

    public record TopShopPoint(
            String shopName,
            long count,
            BigDecimal amount
    ) {
    }

    public record RoleDashboardSummary(
            String role,
            long activeCount,
            long deliveredCount,
            long todaysBookings,
            long pendingDeliveries,
            BigDecimal pendingPaymentAmount,
            BigDecimal collectedCashToday,
            BigDecimal collectedTotalToday,
            List<ParcelResponse> recentParcels
    ) {
    }
}
