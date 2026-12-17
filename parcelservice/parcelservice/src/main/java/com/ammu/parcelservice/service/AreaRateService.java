package com.ammu.parcelservice.service;

import com.ammu.parcelservice.dto.AdminCatalogDto.AreaRateRequest;
import com.ammu.parcelservice.dto.AdminCatalogDto.AreaRateResponse;
import com.ammu.parcelservice.entity.AreaRate;
import com.ammu.parcelservice.entity.DeliveryArea;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.AreaRateRepository;
import com.ammu.parcelservice.repository.DeliveryAreaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

/**
 * Manages delivery areas and dynamic per-box rates without mutating existing parcel totals.
 */
@Service
public class AreaRateService {

    private final DeliveryAreaRepository areaRepository;
    private final AreaRateRepository rateRepository;
    private final AuditService auditService;

    public AreaRateService(
            DeliveryAreaRepository areaRepository,
            AreaRateRepository rateRepository,
            AuditService auditService
    ) {
        this.areaRepository = areaRepository;
        this.rateRepository = rateRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AreaRateResponse> listAreas(boolean includeInactive) {
        List<DeliveryArea> areas = includeInactive
                ? areaRepository.findAllByOrderByNameAsc()
                : areaRepository.findByActiveTrueOrderByNameAsc();

        return areas.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AreaRateResponse findByAreaIdOrName(Long areaId, String areaName) {
        if (areaId != null) {
            DeliveryArea area = areaRepository.findById(areaId)
                    .orElseThrow(() -> new ResourceNotFoundException("Delivery area not found: " + areaId));
            return toResponse(area);
        }
        if (areaName != null && !areaName.isBlank()) {
            return areaRepository.findByNameIgnoreCase(areaName.trim())
                    .map(this::toResponse)
                    .orElse(null);
        }
        return null;
    }

    @Transactional
    public AreaRateResponse createArea(AreaRateRequest req) {
        if (req == null) {
            throw new BadRequestException("Area details are required.");
        }
        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Area name is required.");
        }
        if (areaRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new BadRequestException("Delivery area '" + name + "' already exists.");
        }
        if (req.pricePerBox() == null || req.pricePerBox().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Price per box must be greater than 0.");
        }

        String code = normalizeBlank(req.code());
        if (code == null) {
            code = name.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
            code = code.length() >= 3 ? code.substring(0, 3) : code;
        } else {
            code = code.toUpperCase(Locale.ROOT);
        }
        if (areaRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new BadRequestException("Area code '" + code + "' already exists.");
        }

        LocalDateTime now = LocalDateTime.now();
        DeliveryArea area = new DeliveryArea();
        area.setName(name);
        area.setCode(code);
        area.setActive(req.active() == null || req.active());
        area.setCreatedAt(now);
        area.setUpdatedAt(now);
        DeliveryArea savedArea = areaRepository.save(area);

        AreaRate rate = new AreaRate();
        rate.setAreaId(savedArea.getId());
        rate.setAreaName(savedArea.getName());
        rate.setPricePerBox(req.pricePerBox());
        rate.setEffectiveFrom(now);
        rate.setActive(true);
        rate.setCreatedAt(now);
        rate.setUpdatedAt(now);
        rateRepository.save(rate);

        auditService.record("AREA_CREATED", "DELIVERY_AREA", String.valueOf(savedArea.getId()),
                "Created area " + savedArea.getName() + " at Rs." + req.pricePerBox() + "/box");

        return toResponse(savedArea);
    }

    @Transactional
    public AreaRateResponse updateArea(Long id, AreaRateRequest req) {
        if (req == null) {
            throw new BadRequestException("Area details are required.");
        }
        DeliveryArea area = areaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery area not found: " + id));

        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Area name is required.");
        }
        areaRepository.findByNameIgnoreCase(name).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new BadRequestException("Delivery area '" + name + "' already exists.");
            }
        });

        String code = normalizeBlank(req.code());
        if (code != null) {
            code = code.toUpperCase(Locale.ROOT);
            final String finalCode = code;
            areaRepository.findByCodeIgnoreCase(finalCode).ifPresent(other -> {
                if (!other.getId().equals(id)) {
                    throw new BadRequestException("Area code '" + finalCode + "' already exists.");
                }
            });
            area.setCode(finalCode);
        }

        LocalDateTime now = LocalDateTime.now();
        area.setName(name);
        if (req.active() != null) {
            area.setActive(req.active());
        }
        area.setUpdatedAt(now);
        DeliveryArea savedArea = areaRepository.save(area);

        if (req.pricePerBox() != null) {
            if (req.pricePerBox().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Price per box must be greater than 0.");
            }
            AreaRate current = rateRepository.findFirstByAreaIdAndActiveTrueOrderByEffectiveFromDescIdDesc(id).orElse(null);
            boolean rateChanged = current == null
                    || current.getPricePerBox().compareTo(req.pricePerBox()) != 0
                    || !savedArea.getName().equals(current.getAreaName());
            if (rateChanged) {
                if (current != null) {
                    current.setActive(false);
                    current.setUpdatedAt(now);
                    rateRepository.save(current);
                }
                AreaRate next = new AreaRate();
                next.setAreaId(savedArea.getId());
                next.setAreaName(savedArea.getName());
                next.setPricePerBox(req.pricePerBox());
                next.setEffectiveFrom(now);
                next.setActive(true);
                next.setCreatedAt(now);
                next.setUpdatedAt(now);
                rateRepository.save(next);
            }
        }

        auditService.record("AREA_UPDATED", "DELIVERY_AREA", String.valueOf(savedArea.getId()),
                "Updated area " + savedArea.getName() + (req.pricePerBox() != null ? " price Rs." + req.pricePerBox() + "/box" : ""));
        return toResponse(savedArea);
    }

    @Transactional
    public AreaRateResponse toggleArea(Long id) {
        DeliveryArea area = areaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery area not found: " + id));
        area.setActive(!area.isActive());
        area.setUpdatedAt(LocalDateTime.now());
        DeliveryArea saved = areaRepository.save(area);
        auditService.record("AREA_TOGGLED", "DELIVERY_AREA", String.valueOf(id),
                saved.getName() + " active=" + saved.isActive());
        return toResponse(saved);
    }

    private AreaRateResponse toResponse(DeliveryArea area) {
        AreaRate rate = rateRepository.findFirstByAreaIdAndActiveTrueOrderByEffectiveFromDescIdDesc(area.getId()).orElse(null);
        return new AreaRateResponse(
                area.getId(),
                area.getName(),
                area.getCode(),
                area.isActive(),
                rate != null ? rate.getId() : null,
                rate != null ? rate.getPricePerBox() : null,
                rate != null ? rate.getEffectiveFrom() : null
        );
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
