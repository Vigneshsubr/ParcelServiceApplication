package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.Shop;
import com.ammu.parcelservice.entity.ShopType;

/**
 * API response DTO representing a shop record.
 */
public record ShopResponse(
        Long id,
        String name,
        String phone,
        String area,
        String address,
        ShopType shopType,
        boolean active,
        long parcelCount
) {
    public static ShopResponse from(Shop shop, long parcelCount) {
        return new ShopResponse(
                shop.getId(),
                shop.getName(),
                shop.getPhone(),
                shop.getArea(),
                shop.getAddress(),
                shop.getShopType(),
                shop.isActive(),
                parcelCount
        );
    }
}
