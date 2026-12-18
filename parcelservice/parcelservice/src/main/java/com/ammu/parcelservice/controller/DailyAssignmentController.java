package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.DailyAssignmentDto.AssignDateRequest;
import com.ammu.parcelservice.dto.DailyAssignmentDto.DailyAssignmentOverviewResponse;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.DailyAssignmentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

/**
 * Admin-only endpoints for Daily Staff Assignment (One date = One staff member = All eligible parcels).
 */
@RestController
@RequestMapping("/api/assignments")
@RequireRole({"ADMIN"})
public class DailyAssignmentController {

    private final DailyAssignmentService assignmentService;

    public DailyAssignmentController(DailyAssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @GetMapping("/daily")
    public DailyAssignmentOverviewResponse getDailyOverview(@RequestParam(required = false) String date) {
        LocalDate parsed = null;
        if (date != null && !date.isBlank()) {
            try {
                parsed = LocalDate.parse(date.trim());
            } catch (DateTimeParseException ex) {
                throw new BadRequestException("Invalid date '" + date + "'. Expected YYYY-MM-DD.");
            }
        }
        return assignmentService.getOverview(parsed);
    }

    @PostMapping("/daily")
    public DailyAssignmentOverviewResponse assignDateToStaff(@RequestBody AssignDateRequest request) {
        return assignmentService.assignDateToStaff(request);
    }
}
