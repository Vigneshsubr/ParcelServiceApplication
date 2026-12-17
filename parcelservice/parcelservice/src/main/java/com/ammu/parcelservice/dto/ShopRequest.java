package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.ShopType;

/**
 * Request payload for creating or updating a shop.
 */
public record ShopRequest(
        String name,
        String phone,
        String area,
        String address,
        ShopType shopType
) {
}
