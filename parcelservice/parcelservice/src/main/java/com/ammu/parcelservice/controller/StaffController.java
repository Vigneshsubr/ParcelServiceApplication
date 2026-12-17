package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.AdminCatalogDto.StaffRequest;
import com.ammu.parcelservice.dto.AdminCatalogDto.StaffResponse;
import com.ammu.parcelservice.service.StaffService;
import org.springframework.http.HttpStatus;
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

import java.util.List;

/**
 * REST endpoints for managing staff accounts and performance reporting.
 */
@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    @RequireRole({"ADMIN", "STAFF"})
    public List<StaffResponse> listStaff(@RequestParam(defaultValue = "false") boolean includeInactive) {
        return staffService.listStaff(includeInactive);
    }

    @PostMapping
    @RequireRole({"ADMIN"})
    public ResponseEntity<StaffResponse> createStaff(@RequestBody StaffRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(staffService.createStaff(req));
    }

    @PutMapping("/{id}")
    @RequireRole({"ADMIN"})
    public StaffResponse updateStaff(@PathVariable Long id, @RequestBody StaffRequest req) {
        return staffService.updateStaff(id, req);
    }

    @PatchMapping("/{id}/toggle")
    @RequireRole({"ADMIN"})
    public StaffResponse toggleStaff(@PathVariable Long id) {
        return staffService.toggleStaff(id);
    }
}
