package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.DailyReportResponse;
import com.ammu.parcelservice.dto.DashboardReportResponse;
import com.ammu.parcelservice.dto.DashboardReportResponse.RoleDashboardSummary;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.HandoverResponse;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.ReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

/**
 * REST endpoints for daily reporting, role dashboards, handover ledger, analytics, and CSV/Excel exports.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/daily")
    @RequireRole({"ADMIN", "STAFF"})
    public DailyReportResponse getDailyReport(@RequestParam(required = false) String date) {
        return reportService.getDailyReport(parseDate(date, "date"));
    }

    @GetMapping("/dashboard")
    @RequireRole({"ADMIN", "STAFF"})
    public DashboardReportResponse getDashboardReport(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        return reportService.getDashboardReport(
                parseDate(from, "from"),
                parseDate(to, "to")
        );
    }

    @GetMapping("/handovers")
    @RequireRole({"ADMIN", "STAFF"})
    public List<HandoverResponse> listHandovers(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        return reportService.listHandovers(parseDate(from, "from"), parseDate(to, "to"));
    }

    @GetMapping("/role-summary")
    public RoleDashboardSummary getRoleSummary() {
        return reportService.getRoleDashboardSummary();
    }

    @GetMapping("/export/csv")
    @RequireRole({"ADMIN"})
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false, defaultValue = "parcels") String type
    ) {
        String cleanType = type.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\-]", "");
        if (cleanType.isEmpty()) cleanType = "parcels";
        String csv = reportService.exportReportCsv(parseDate(from, "from"), parseDate(to, "to"), cleanType);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ammu-" + cleanType + "-report.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    private static LocalDate parseDate(String raw, String paramName) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid " + paramName + " '" + raw + "'. Expected ISO format YYYY-MM-DD.");
        }
    }
}
