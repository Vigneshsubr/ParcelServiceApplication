package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.AssignDeliveryRequest;
import com.ammu.parcelservice.dto.CreateParcelRequest;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.CancelParcelRequest;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.PagedParcelsResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.ParcelDetailResponse;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.UpdateParcelRequest;
import com.ammu.parcelservice.dto.UpdatePhoneRequest;
import com.ammu.parcelservice.dto.UpdateStatusRequest;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.ParcelService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

/**
 * REST endpoints for managing parcels, tracking, photo uploads, assignment, and status transitions.
 */
@RestController
@RequestMapping("/api/parcels")
public class ParcelController {

    private final ParcelService parcelService;

    public ParcelController(ParcelService parcelService) {
        this.parcelService = parcelService;
    }

    @GetMapping
    public List<ParcelResponse> listParcels(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) String deliveryBoy,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String paymentType,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean assignedToMe
    ) {
        return parcelService.listParcels(
                parseStatus(status),
                area,
                deliveryBoy,
                parseDate(date, "date"),
                parseDate(from, "from"),
                parseDate(to, "to"),
                parsePaymentType(paymentType),
                search,
                assignedToMe
        );
    }

    @GetMapping("/paged")
    public PagedParcelsResponse listParcelsPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) String deliveryBoy,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String paymentType,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean assignedToMe,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return parcelService.listParcelsPaged(
                parseStatus(status),
                area,
                deliveryBoy,
                parseDate(date, "date"),
                parseDate(from, "from"),
                parseDate(to, "to"),
                parsePaymentType(paymentType),
                search,
                assignedToMe,
                page,
                size
        );
    }

    @GetMapping("/track/{code}")
    public ParcelDetailResponse trackParcel(@PathVariable String code) {
        return parcelService.trackParcel(code);
    }

    @GetMapping("/{parcelNo}")
    public ParcelResponse getParcel(@PathVariable String parcelNo) {
        return parcelService.getParcel(parcelNo);
    }

    @GetMapping("/{parcelNo}/details")
    public ParcelDetailResponse getParcelDetails(@PathVariable String parcelNo) {
        return parcelService.getParcelDetails(parcelNo);
    }

    @PostMapping
    public ResponseEntity<ParcelResponse> createParcel(@RequestBody CreateParcelRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(parcelService.createParcel(request));
    }

    @PutMapping("/{parcelNo}")
    @RequireRole({"ADMIN"})
    public ParcelResponse updateParcel(@PathVariable String parcelNo, @RequestBody UpdateParcelRequest request) {
        return parcelService.updateParcel(parcelNo, request);
    }

    @PatchMapping("/{parcelNo}/cancel")
    @RequireRole({"ADMIN"})
    public ParcelResponse cancelParcel(@PathVariable String parcelNo, @RequestBody CancelParcelRequest request) {
        return parcelService.cancelParcel(parcelNo, request);
    }

    @PostMapping(value = "/{parcelNo}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @RequireRole({"ADMIN", "STAFF"})
    public ParcelResponse uploadPhoto(
            @PathVariable String parcelNo,
            @RequestParam("file") MultipartFile file
    ) {
        return parcelService.uploadPhoto(parcelNo, file);
    }

    @PatchMapping("/{parcelNo}/assign")
    @RequireRole({"ADMIN", "STAFF"})
    public ParcelResponse assignDeliveryBoy(
            @PathVariable String parcelNo,
            @RequestBody AssignDeliveryRequest request
    ) {
        return parcelService.assignDeliveryBoy(parcelNo, request);
    }

    @PatchMapping("/{parcelNo}/phone")
    @RequireRole({"ADMIN", "STAFF"})
    public ParcelResponse updateSenderPhone(
            @PathVariable String parcelNo,
            @RequestBody UpdatePhoneRequest request
    ) {
        return parcelService.updateSenderPhone(parcelNo, request);
    }

    @PatchMapping("/{parcelNo}/status")
    @RequireRole({"ADMIN", "STAFF"})
    public ParcelResponse updateStatus(
            @PathVariable String parcelNo,
            @RequestBody UpdateStatusRequest request
    ) {
        return parcelService.updateStatus(parcelNo, request);
    }

    private static ParcelStatus parseStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return ParcelStatus.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid status '" + raw + "'.");
        }
    }

    private static PaymentType parsePaymentType(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return PaymentType.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid paymentType '" + raw + "'.");
        }
    }

    private static LocalDate parseDate(String raw, String name) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid " + name + " '" + raw + "'. Expected YYYY-MM-DD.");
        }
    }
}
