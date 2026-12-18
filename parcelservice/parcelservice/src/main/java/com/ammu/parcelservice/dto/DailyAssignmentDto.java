package com.ammu.parcelservice.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs for Admin Daily Staff Assignment (One date = One staff member = All eligible parcels).
 */
public final class DailyAssignmentDto {

    private DailyAssignmentDto() {
    }

    public record AssignDateRequest(
            LocalDate date,
            Long staffId,
            String notes
    ) {
    }

    public record DailyAssignmentRecordDto(
            Long id,
            LocalDate assignmentDate,
            Long staffId,
            Long staffUserId,
            String staffName,
            String assignedByName,
            Integer assignedParcelCount,
            String notes,
            boolean active,
            LocalDateTime createdAt
    ) {
    }

    public record DailyAssignmentOverviewResponse(
            LocalDate date,
            DailyAssignmentRecordDto activeAssignment,
            int eligibleParcelCount,
            List<ParcelResponse> eligibleParcels,
            List<DailyAssignmentRecordDto> history
    ) {
    }
}
