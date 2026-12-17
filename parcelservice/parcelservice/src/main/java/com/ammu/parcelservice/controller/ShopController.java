package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.ShopRequest;
import com.ammu.parcelservice.dto.ShopResponse;
import com.ammu.parcelservice.entity.ShopType;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.service.ShopService;
import com.ammu.parcelservice.service.ShopService.DeleteShopResult;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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
import java.util.Locale;

/**
 * REST endpoints for searching, creating, editing, soft-deleting, and restoring shops.
 */
@RestController
@RequestMapping("/api/shops")
public class ShopController {

    private final ShopService shopService;

    public ShopController(ShopService shopService) {
        this.shopService = shopService;
    }

    @GetMapping
    public List<ShopResponse> searchShops(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "false") boolean includeInactive
    ) {
        ShopType parsedType = parseType(type);
        return shopService.searchShops(search, parsedType, includeInactive);
    }

    @PostMapping
    @RequireRole({"ADMIN", "STAFF"})
    public ResponseEntity<ShopResponse> createShop(@RequestBody ShopRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(shopService.createShop(request));
    }

    @PutMapping("/{id}")
    @RequireRole({"ADMIN", "STAFF"})
    public ShopResponse updateShop(@PathVariable Long id, @RequestBody ShopRequest request) {
        return shopService.updateShop(id, request);
    }

    @DeleteMapping("/{id}")
    @RequireRole({"ADMIN"})
    public DeleteShopResult deleteShop(@PathVariable Long id) {
        return shopService.deleteShop(id);
    }

    @PatchMapping("/{id}/restore")
    @RequireRole({"ADMIN"})
    public ShopResponse restoreShop(@PathVariable Long id) {
        return shopService.restoreShop(id);
    }

    private static ShopType parseType(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return ShopType.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid shop type '" + raw + "'. Allowed: PICKUP, DELIVERY, BOTH.");
        }
    }
}
