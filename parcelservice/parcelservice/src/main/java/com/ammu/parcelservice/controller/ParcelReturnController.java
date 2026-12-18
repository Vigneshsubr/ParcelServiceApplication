package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.ParcelReturnDto.FailedReturnParcelItem;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReschedulePayload;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnDecisionPayload;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnProgressPayload;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnRequestPayload;
import com.ammu.parcelservice.service.ParcelReturnService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for Failed delivery review, Admin reschedule, Staff return requests,
 * Admin return approval/rejection, and Return-to-Sender transit updates.
 */
@RestController
@RequestMapping("/api/returns")
@RequireRole({"ADMIN", "STAFF"})
public class ParcelReturnController {

    private final ParcelReturnService returnService;

    public ParcelReturnController(ParcelReturnService returnService) {
        this.returnService = returnService;
    }

    @GetMapping
    public List<FailedReturnParcelItem> listFailedAndReturns(@RequestParam(required = false) String status) {
        return returnService.listFailedAndReturns(status);
    }

    @PostMapping("/{parcelNo}/request")
    public FailedReturnParcelItem requestReturn(
            @PathVariable String parcelNo,
            @RequestBody ReturnRequestPayload payload
    ) {
        return returnService.requestReturn(parcelNo, payload);
    }

    @PostMapping("/{parcelNo}/approve")
    @RequireRole({"ADMIN"})
    public FailedReturnParcelItem approveReturn(
            @PathVariable String parcelNo,
            @RequestBody(required = false) ReturnDecisionPayload payload
    ) {
        return returnService.approveReturn(parcelNo, payload);
    }

    @PostMapping("/{parcelNo}/reject")
    @RequireRole({"ADMIN"})
    public FailedReturnParcelItem rejectReturn(
            @PathVariable String parcelNo,
            @RequestBody ReturnDecisionPayload payload
    ) {
        return returnService.rejectReturn(parcelNo, payload);
    }

    @PostMapping("/{parcelNo}/reschedule")
    @RequireRole({"ADMIN"})
    public FailedReturnParcelItem rescheduleDelivery(
            @PathVariable String parcelNo,
            @RequestBody(required = false) ReschedulePayload payload
    ) {
        return returnService.rescheduleDelivery(parcelNo, payload);
    }

    @PostMapping("/{parcelNo}/progress")
    public FailedReturnParcelItem updateReturnProgress(
            @PathVariable String parcelNo,
            @RequestBody ReturnProgressPayload payload
    ) {
        return returnService.updateReturnProgress(parcelNo, payload);
    }
}
