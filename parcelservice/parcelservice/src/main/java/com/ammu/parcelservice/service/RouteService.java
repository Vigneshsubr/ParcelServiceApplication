package com.ammu.parcelservice.service;

import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.dto.RouteDto.RouteResponse;
import com.ammu.parcelservice.dto.RouteDto.RouteSheetResponse;
import com.ammu.parcelservice.dto.RouteDto.RouteSheetStop;
import com.ammu.parcelservice.dto.RouteDto.RouteStopDto;
import com.ammu.parcelservice.dto.RouteDto.UpdateRouteStopsRequest;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.Route;
import com.ammu.parcelservice.entity.RouteStop;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.RouteRepository;
import com.ammu.parcelservice.repository.RouteStopRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Manages delivery routes, editable stop order, and printable route sheet generation.
 */
@Service
public class RouteService {

    private final RouteRepository routeRepository;
    private final RouteStopRepository routeStopRepository;
    private final ParcelRepository parcelRepository;

    public RouteService(
            RouteRepository routeRepository,
            RouteStopRepository routeStopRepository,
            ParcelRepository parcelRepository
    ) {
        this.routeRepository = routeRepository;
        this.routeStopRepository = routeStopRepository;
        this.parcelRepository = parcelRepository;
    }

    @Transactional(readOnly = true)
    public List<RouteResponse> listRoutes() {
        return routeRepository.findAllByOrderByIdAsc().stream()
                .map(this::toRouteResponse)
                .toList();
    }

    @Transactional
    public RouteResponse updateStops(Long routeId, UpdateRouteStopsRequest req) {
        if (req == null || req.stops() == null || req.stops().isEmpty()) {
            throw new BadRequestException("At least one route stop is required.");
        }
        Route route = findRouteOrThrow(routeId);
        if (req.driverName() != null) {
            route.setDriverName(normalizeBlank(req.driverName()));
        }
        if (req.vehicleNo() != null) {
            route.setVehicleNo(normalizeBlank(req.vehicleNo()));
        }
        routeRepository.save(route);

        Set<String> seenLower = new LinkedHashSet<>();
        List<String> cleanedStops = new ArrayList<>();
        for (String raw : req.stops()) {
            String trimmed = normalizeBlank(raw);
            if (trimmed != null && seenLower.add(trimmed.toLowerCase(Locale.ROOT))) {
                cleanedStops.add(trimmed);
            }
        }
        if (cleanedStops.isEmpty()) {
            throw new BadRequestException("At least one valid stop name is required.");
        }

        routeStopRepository.deleteByRouteId(route.getId());
        routeStopRepository.flush();

        int order = 1;
        for (String areaName : cleanedStops) {
            RouteStop stop = new RouteStop();
            stop.setRouteId(route.getId());
            stop.setAreaName(areaName);
            stop.setStopOrder(order++);
            routeStopRepository.save(stop);
        }

        return toRouteResponse(route);
    }

    @Transactional(readOnly = true)
    public RouteSheetResponse getRouteSheet(Long routeId, LocalDate date) {
        Route route = findRouteOrThrow(routeId);
        RouteResponse routeResponse = toRouteResponse(route);
        List<Parcel> allParcels = parcelRepository.findAll();

        List<RouteSheetStop> sheetStops = new ArrayList<>();
        int totalParcels = 0;
        int totalBoxes = 0;
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (RouteStopDto stop : routeResponse.stops()) {
            String stopAreaLower = stop.areaName().toLowerCase(Locale.ROOT);
            List<ParcelResponse> matching = allParcels.stream()
                    .filter(p -> p.getArea() != null && p.getArea().trim().toLowerCase(Locale.ROOT).equals(stopAreaLower))
                    .filter(p -> date != null
                            ? (p.getBookedDate() != null && date.equals(p.getBookedDate().toLocalDate()))
                            : (p.getStatus() == ParcelStatus.BOOKED || p.getStatus() == ParcelStatus.OUT))
                    .map(ParcelResponse::from)
                    .toList();

            totalParcels += matching.size();
            for (ParcelResponse p : matching) {
                totalBoxes += p.boxCount() != null ? p.boxCount() : 1;
                if (p.amount() != null) {
                    totalAmount = totalAmount.add(p.amount());
                }
            }
            sheetStops.add(new RouteSheetStop(stop.stopOrder(), stop.areaName(), matching));
        }

        return new RouteSheetResponse(
                routeResponse,
                date,
                totalParcels,
                totalBoxes,
                totalAmount,
                sheetStops
        );
    }

    private Route findRouteOrThrow(Long id) {
        return routeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Route not found: " + id));
    }

    private RouteResponse toRouteResponse(Route route) {
        List<RouteStopDto> stops = routeStopRepository.findByRouteIdOrderByStopOrderAsc(route.getId()).stream()
                .map(s -> new RouteStopDto(s.getId(), s.getAreaName(), s.getStopOrder()))
                .toList();
        return new RouteResponse(route.getId(), route.getName(), route.getDriverName(), route.getVehicleNo(), stops);
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
