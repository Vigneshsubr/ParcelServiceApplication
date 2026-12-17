package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.RouteDto.RouteResponse;
import com.ammu.parcelservice.dto.RouteDto.RouteSheetResponse;
import com.ammu.parcelservice.dto.RouteDto.UpdateRouteStopsRequest;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.RouteService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;

/**
 * REST endpoints for delivery routes, stop order editing, and route sheets.
 */
@RestController
@RequestMapping("/api/routes")
@RequireRole({"ADMIN", "STAFF"})
public class RouteController {

    private final RouteService routeService;

    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    @GetMapping
    public List<RouteResponse> listRoutes() {
        return routeService.listRoutes();
    }

    @PutMapping("/{id}/stops")
    public RouteResponse updateStops(
            @PathVariable Long id,
            @RequestBody UpdateRouteStopsRequest request
    ) {
        return routeService.updateStops(id, request);
    }

    @GetMapping("/{id}/sheet")
    public RouteSheetResponse getRouteSheet(
            @PathVariable Long id,
            @RequestParam(required = false) String date
    ) {
        LocalDate parsedDate = null;
        if (date != null && !date.isBlank()) {
            try {
                parsedDate = LocalDate.parse(date.trim());
            } catch (DateTimeParseException ex) {
                throw new BadRequestException("Invalid date '" + date + "'. Expected ISO format YYYY-MM-DD.");
            }
        }
        return routeService.getRouteSheet(id, parsedDate);
    }
}
