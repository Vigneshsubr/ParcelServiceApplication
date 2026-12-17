package com.ammu.parcelservice.service;

import com.ammu.parcelservice.dto.ShopRequest;
import com.ammu.parcelservice.dto.ShopResponse;
import com.ammu.parcelservice.entity.Shop;
import com.ammu.parcelservice.entity.ShopType;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ShopRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Business logic for listing, searching, creating, editing, soft-deleting, and restoring shops.
 */
@Service
public class ShopService {

    private final ShopRepository shopRepository;
    private final ParcelRepository parcelRepository;

    public ShopService(ShopRepository shopRepository, ParcelRepository parcelRepository) {
        this.shopRepository = shopRepository;
        this.parcelRepository = parcelRepository;
    }

    @Transactional(readOnly = true)
    public List<ShopResponse> searchShops(String search, ShopType type, boolean includeInactive) {
        String q = normalizeBlank(search);
        String qLower = q != null ? q.toLowerCase(Locale.ROOT) : null;

        return shopRepository.findAllByOrderByNameAsc().stream()
                .filter(s -> includeInactive || s.isActive())
                .filter(s -> matchesType(s.getShopType(), type))
                .filter(s -> qLower == null || matchesSearch(s, qLower))
                .map(s -> ShopResponse.from(s, parcelRepository.countByShopNameIgnoreCaseOrDeliveryShopIgnoreCase(s.getName(), s.getName())))
                .toList();
    }

    @Transactional
    public ShopResponse createShop(ShopRequest req) {
        if (req == null) {
            throw new BadRequestException("Shop details are required.");
        }
        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Shop name is required.");
        }
        if (shopRepository.existsByNameIgnoreCase(name)) {
            throw new BadRequestException("Shop '" + name + "' already exists.");
        }

        String phone = validatePhone(req.phone());
        Shop shop = new Shop();
        shop.setName(name);
        shop.setPhone(phone);
        shop.setArea(normalizeBlank(req.area()));
        shop.setAddress(normalizeBlank(req.address()));
        shop.setShopType(req.shopType() != null ? req.shopType() : ShopType.BOTH);
        shop.setActive(true);

        Shop saved = shopRepository.save(shop);
        return ShopResponse.from(saved, parcelRepository.countByShopNameIgnoreCaseOrDeliveryShopIgnoreCase(saved.getName(), saved.getName()));
    }

    @Transactional
    public ShopResponse updateShop(Long id, ShopRequest req) {
        if (req == null) {
            throw new BadRequestException("Shop details are required.");
        }
        Shop shop = findShopOrThrow(id);
        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Shop name is required.");
        }
        if (shopRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new BadRequestException("Shop '" + name + "' already exists.");
        }

        shop.setName(name);
        shop.setPhone(validatePhone(req.phone()));
        shop.setArea(normalizeBlank(req.area()));
        shop.setAddress(normalizeBlank(req.address()));
        if (req.shopType() != null) {
            shop.setShopType(req.shopType());
        }

        Shop saved = shopRepository.save(shop);
        return ShopResponse.from(saved, parcelRepository.countByShopNameIgnoreCaseOrDeliveryShopIgnoreCase(saved.getName(), saved.getName()));
    }

    /**
     * Marks shop inactive if it has parcels; otherwise deletes it from the database.
     */
    @Transactional
    public DeleteShopResult deleteShop(Long id) {
        Shop shop = findShopOrThrow(id);
        long parcelCount = parcelRepository.countByShopNameIgnoreCaseOrDeliveryShopIgnoreCase(shop.getName(), shop.getName());
        if (parcelCount > 0) {
            shop.setActive(false);
            Shop saved = shopRepository.save(shop);
            return new DeleteShopResult(true, false, ShopResponse.from(saved, parcelCount),
                    "Shop has " + parcelCount + " parcel(s); marked as inactive.");
        }
        shopRepository.delete(shop);
        return new DeleteShopResult(false, true, null, "Shop deleted.");
    }

    @Transactional
    public ShopResponse restoreShop(Long id) {
        Shop shop = findShopOrThrow(id);
        shop.setActive(true);
        Shop saved = shopRepository.save(shop);
        return ShopResponse.from(saved, parcelRepository.countByShopNameIgnoreCaseOrDeliveryShopIgnoreCase(saved.getName(), saved.getName()));
    }

    private Shop findShopOrThrow(Long id) {
        return shopRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found: " + id));
    }

    private static boolean matchesType(ShopType shopType, ShopType filter) {
        if (filter == null) {
            return true;
        }
        if (filter == ShopType.PICKUP) {
            return shopType == ShopType.PICKUP || shopType == ShopType.BOTH;
        }
        if (filter == ShopType.DELIVERY) {
            return shopType == ShopType.DELIVERY || shopType == ShopType.BOTH;
        }
        return shopType == filter;
    }

    private static boolean matchesSearch(Shop shop, String qLower) {
        return (shop.getName() != null && shop.getName().toLowerCase(Locale.ROOT).contains(qLower))
                || (shop.getArea() != null && shop.getArea().toLowerCase(Locale.ROOT).contains(qLower))
                || (shop.getPhone() != null && shop.getPhone().toLowerCase(Locale.ROOT).contains(qLower));
    }

    private static String validatePhone(String rawPhone) {
        String phone = normalizeBlank(rawPhone);
        if (phone != null && !phone.matches("^[0-9+\\-\\s]{7,20}$")) {
            throw new BadRequestException("Shop phone must be 7 to 20 digits/characters.");
        }
        return phone;
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public record DeleteShopResult(
            boolean inactivated,
            boolean deleted,
            ShopResponse shop,
            String message
    ) {
    }
}
