package com.ammu.parcelservice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTOs for delivery areas/rates, customers, and staff management.
 */
public final class AdminCatalogDto {

    private AdminCatalogDto() {
    }

    public record AreaRateResponse(
            Long id,
            String name,
            String code,
            boolean active,
            Long rateId,
            BigDecimal pricePerBox,
            LocalDateTime effectiveFrom
    ) {
    }

    public record AreaRateRequest(
            String name,
            String code,
            BigDecimal pricePerBox,
            Boolean active
    ) {
    }

    public record CustomerResponse(
            Long id,
            Long userId,
            String name,
            String phone,
            String email,
            String address,
            String area,
            boolean active,
            long parcelCount,
            BigDecimal totalAmount
    ) {
    }

    public record CustomerRequest(
            String name,
            String phone,
            String email,
            String address,
            String area,
            Boolean active
    ) {
    }

    public record StaffResponse(
            Long id,
            Long userId,
            String username,
            String staffCode,
            String name,
            String phone,
            String email,
            String vehicleNo,
            String assignedAreas,
            boolean active,
            long assignedCount,
            long deliveredCount,
            BigDecimal collectedCash,
            BigDecimal collectedUpi,
            BigDecimal collectedCard,
            BigDecimal collectedOther,
            BigDecimal collectedTotal
    ) {
    }

    public record StaffRequest(
            String username,
            String password,
            String name,
            String phone,
            String email,
            String vehicleNo,
            String assignedAreas,
            Boolean active
    ) {
    }

    public record CompanySettingsRequest(
            String companyName,
            String tagline,
            String phone,
            String email,
            String address,
            String gstNo,
            String receiptHeader,
            String receiptFooter
    ) {
    }
}
