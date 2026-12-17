package com.ammu.parcelservice.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * DTOs for delivery routes, stop ordering, and printable route sheets.
 */
public final class RouteDto {

    private RouteDto() {
    }

    public record RouteStopDto(
            Long id,
            String areaName,
            Integer stopOrder
    ) {
    }

    public record RouteResponse(
            Long id,
            String name,
            String driverName,
            String vehicleNo,
            List<RouteStopDto> stops
    ) {
    }

    public record UpdateRouteStopsRequest(
            String driverName,
            String vehicleNo,
            List<String> stops
    ) {
    }

    public record RouteSheetStop(
            int stopOrder,
            String areaName,
            List<ParcelResponse> parcels
    ) {
    }

    public record RouteSheetResponse(
            RouteResponse route,
            LocalDate date,
            int totalParcels,
            int totalBoxes,
            BigDecimal totalAmount,
            List<RouteSheetStop> stops
    ) {
    }
}
