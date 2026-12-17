package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.AdminCatalogDto.AreaRateRequest;
import com.ammu.parcelservice.dto.AdminCatalogDto.AreaRateResponse;
import com.ammu.parcelservice.service.AreaRateService;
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
 * REST endpoints for delivery areas and per-box pricing rates.
 */
@RestController
@RequestMapping("/api/areas")
public class AreaRateController {

    private final AreaRateService areaRateService;

    public AreaRateController(AreaRateService areaRateService) {
        this.areaRateService = areaRateService;
    }

    @GetMapping
    public List<AreaRateResponse> listAreas(@RequestParam(defaultValue = "false") boolean includeInactive) {
        return areaRateService.listAreas(includeInactive);
    }

    @PostMapping
    @RequireRole({"ADMIN"})
    public ResponseEntity<AreaRateResponse> createArea(@RequestBody AreaRateRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(areaRateService.createArea(req));
    }

    @PutMapping("/{id}")
    @RequireRole({"ADMIN"})
    public AreaRateResponse updateArea(@PathVariable Long id, @RequestBody AreaRateRequest req) {
        return areaRateService.updateArea(id, req);
    }

    @PatchMapping("/{id}/toggle")
    @RequireRole({"ADMIN"})
    public AreaRateResponse toggleArea(@PathVariable Long id) {
        return areaRateService.toggleArea(id);
    }
}
