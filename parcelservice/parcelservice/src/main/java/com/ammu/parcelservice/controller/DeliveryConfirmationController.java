package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.AttemptResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.CollectionReportResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.ConfirmDeliveryRequest;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.DailyDeliveryParcelItem;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.DailyDeliverySummaryResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.HandoverRequest;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.HandoverResponse;
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.VerifyHandoverRequest;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.DeliveryConfirmationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;

/**
 * REST endpoints for Today's Delivery queue, delivery confirmation, failed attempts,
 * date-wise history, collection report, and driver cash handover.
 */
@RestController
@RequestMapping("/api/deliveries")
@RequireRole({"ADMIN", "STAFF"})
public class DeliveryConfirmationController {

    private final DeliveryConfirmationService deliveryConfirmationService;

    public DeliveryConfirmationController(DeliveryConfirmationService deliveryConfirmationService) {
        this.deliveryConfirmationService = deliveryConfirmationService;
    }

    @GetMapping("/daily")
    public DailyDeliverySummaryResponse getDailyDeliveries(@RequestParam(required = false) String date) {
        return deliveryConfirmationService.getDailyDeliveries(parseDate(date));
    }

    @PostMapping("/{parcelNo}/confirm")
    public DailyDeliveryParcelItem confirmDelivery(
            @PathVariable String parcelNo,
            @RequestBody ConfirmDeliveryRequest request
    ) {
        return deliveryConfirmationService.confirmDelivery(parcelNo, request);
    }

    @GetMapping("/{parcelNo}/attempts")
    public List<AttemptResponse> getParcelAttempts(@PathVariable String parcelNo) {
        return deliveryConfirmationService.getParcelAttempts(parcelNo);
    }

    @GetMapping("/collection-report")
    public CollectionReportResponse getCollectionReport(
            @RequestParam(required = false) String date,
            @RequestParam(required = false, defaultValue = "payment") String dateBy
    ) {
        return deliveryConfirmationService.getCollectionReport(parseDate(date), dateBy);
    }

    @PostMapping("/handovers")
    public ResponseEntity<CollectionReportResponse> recordHandover(@RequestBody HandoverRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(deliveryConfirmationService.recordHandover(request));
    }

    @PatchMapping("/handovers/{id}/verify")
    @RequireRole({"ADMIN"})
    public HandoverResponse verifyHandover(
            @PathVariable Long id,
            @RequestBody VerifyHandoverRequest request
    ) {
        return deliveryConfirmationService.verifyHandover(id, request);
    }

    private static LocalDate parseDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid date '" + raw + "'. Expected YYYY-MM-DD.");
        }
    }
}
