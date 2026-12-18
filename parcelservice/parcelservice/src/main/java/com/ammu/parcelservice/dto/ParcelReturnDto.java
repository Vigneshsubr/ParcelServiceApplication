package com.ammu.parcelservice.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs for the complete Failed -> Return Request -> Admin Approve/Reject -> Return Transit -> Returned workflow.
 */
public final class ParcelReturnDto {

    private ParcelReturnDto() {
    }

    public record ReturnRequestPayload(
            String reason,
            String notes
    ) {
    }

    public record ReturnDecisionPayload(
            String reason,
            String notes
    ) {
    }

    public record ReschedulePayload(
            LocalDate rescheduleDate,
            String remarks
    ) {
    }

    public record ReturnProgressPayload(
            String status, // RETURN_IN_TRANSIT or RETURNED_TO_SENDER
            String notes
    ) {
    }

    public record ReturnRequestHistoryDto(
            Long id,
            String parcelNo,
            String status,
            String reason,
            String requestedByName,
            LocalDateTime requestedAt,
            String reviewedByName,
            LocalDateTime reviewedAt,
            String rejectionReason,
            String reviewNotes,
            LocalDateTime inTransitAt,
            LocalDateTime returnedToSenderAt,
            String updatedByName
    ) {
    }

    public record FailedReturnParcelItem(
            ParcelResponse parcel,
            List<ReturnRequestHistoryDto> returnHistory
    ) {
    }
}
