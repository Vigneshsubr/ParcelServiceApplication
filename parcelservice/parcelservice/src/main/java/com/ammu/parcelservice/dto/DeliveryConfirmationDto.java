package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs for daily delivery confirmation, independent collection status, failed delivery logging,
 * driver handover tracking, and date-wise collection reports.
 */
public final class DeliveryConfirmationDto {

    private DeliveryConfirmationDto() {
    }

    public record ConfirmDeliveryRequest(
            ParcelStatus status,
            LocalDate deliveryDate,
            BigDecimal collectedAmount,
            PaymentMode paymentMethod,
            String failureReason,
            String notes
    ) {
    }

    public record HandoverRequest(
            LocalDate date,
            Long driverId,
            BigDecimal amountHandover,
            String notes
    ) {
    }

    public record AttemptResponse(
            Long id,
            String parcelNo,
            Long driverId,
            String driverName,
            LocalDate deliveryDate,
            ParcelStatus deliveryStatus,
            BigDecimal expectedAmount,
            BigDecimal collectedAmount,
            BigDecimal outstandingAmount,
            CollectionStatus collectionStatus,
            PaymentMode paymentMethod,
            String failureReason,
            String notes,
            LocalDateTime deliveryTimestamp
    ) {
    }

    public record DailyDeliveryParcelItem(
            String parcelNo,
            String trackingNumber,
            String customerName,
            String customerPhone,
            String deliveryAddress,
            String area,
            Integer boxCount,
            ParcelStatus deliveryStatus,
            BigDecimal expectedAmount,
            BigDecimal collectedAmount,
            BigDecimal outstandingAmount,
            CollectionStatus collectionStatus,
            String paymentType,
            PaymentMode paymentMethod,
            LocalDateTime deliveryTimestamp,
            String failureReason,
            LocalDate scheduledDeliveryDate,
            String driverName,
            int attemptCount,
            List<AttemptResponse> attempts
    ) {
    }

    public record DailyDeliverySummaryResponse(
            LocalDate date,
            Long driverId,
            String driverName,
            long totalParcels,
            long deliveredCount,
            long pendingCount,
            long failedCount,
            BigDecimal expectedCollectionTotal,
            BigDecimal totalAmountCollected,
            BigDecimal outstandingAmount,
            List<DailyDeliveryParcelItem> parcels
    ) {
    }

    public record HandoverResponse(
            Long id,
            String handoverRef,
            Long driverId,
            String driverName,
            LocalDate handoverDate,
            BigDecimal amountHandover,
            String notes,
            String recordedByName,
            LocalDateTime handoverTimestamp
    ) {
    }

    public record CollectionReportResponse(
            LocalDate date,
            Long driverId,
            String driverName,
            BigDecimal expectedCollection,
            BigDecimal actuallyCollected,
            BigDecimal outstandingCollection,
            BigDecimal cashCollection,
            BigDecimal upiCollection,
            BigDecimal cardCollection,
            BigDecimal otherCollection,
            BigDecimal amountHandedOver,
            BigDecimal driverRemainingBalance,
            List<HandoverResponse> handovers
    ) {
    }
}
