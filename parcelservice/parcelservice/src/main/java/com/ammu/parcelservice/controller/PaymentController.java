package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.CollectPaymentRequest;
import com.ammu.parcelservice.dto.ParcelWorkflowDto.PaymentTransactionResponse;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

/**
 * REST endpoints for recording collections, viewing payment history, and processing refunds.
 */
@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/payments")
    @RequireRole({"ADMIN"})
    public List<PaymentTransactionResponse> listPayments(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String mode,
            @RequestParam(required = false) String search
    ) {
        LocalDate fromDate = parseDate(from, "from");
        LocalDate toDate = parseDate(to, "to");
        PaymentMode parsedMode = parseMode(mode);
        return paymentService.listPayments(fromDate, toDate, parsedMode, search);
    }

    @PostMapping("/parcels/{parcelNo}/payments")
    @RequireRole({"ADMIN", "STAFF"})
    public ResponseEntity<PaymentTransactionResponse> collectPayment(
            @PathVariable String parcelNo,
            @RequestBody CollectPaymentRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.collectPayment(parcelNo, req));
    }

    @PostMapping("/payments/{id}/refund")
    @RequireRole({"ADMIN"})
    public PaymentTransactionResponse refundPayment(
            @PathVariable Long id,
            @RequestParam(required = false) String notes
    ) {
        return paymentService.refundPayment(id, notes);
    }

    private static LocalDate parseDate(String raw, String name) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid " + name + " date format. Use YYYY-MM-DD.");
        }
    }

    private static PaymentMode parseMode(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return PaymentMode.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid paymentMode '" + raw + "'.");
        }
    }
}
