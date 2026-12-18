package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopAccountParcelItem;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopAccountSummaryResponse;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopAllocationItem;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopPaymentHistoryItem;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopPaymentRequest;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopStatementResponse;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.Shop;
import com.ammu.parcelservice.entity.ShopPayment;
import com.ammu.parcelservice.entity.ShopPaymentAllocation;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.ShopPaymentAllocationRepository;
import com.ammu.parcelservice.repository.ShopPaymentRepository;
import com.ammu.parcelservice.repository.ShopRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Separate Shop ACCOUNT credit management: tracks shop bookings, ACCOUNT outstanding balances,
 * partial and bulk allocations across multiple parcels without double allocation or mixing TOPAY balances.
 */
@Service
public class ShopAccountService {

    private final ShopRepository shopRepository;
    private final ParcelRepository parcelRepository;
    private final ShopPaymentRepository shopPaymentRepository;
    private final ShopPaymentAllocationRepository allocationRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public ShopAccountService(
            ShopRepository shopRepository,
            ParcelRepository parcelRepository,
            ShopPaymentRepository shopPaymentRepository,
            ShopPaymentAllocationRepository allocationRepository,
            PaymentTransactionRepository paymentRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.shopRepository = shopRepository;
        this.parcelRepository = parcelRepository;
        this.shopPaymentRepository = shopPaymentRepository;
        this.allocationRepository = allocationRepository;
        this.paymentRepository = paymentRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ShopAccountSummaryResponse> listShopAccountSummaries(String search) {
        List<Shop> shops = shopRepository.findAllByOrderByNameAsc();
        List<Parcel> allParcels = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc();

        Map<String, Shop> shopByNameLower = new LinkedHashMap<>();
        for (Shop s : shops) {
            if (s.getName() != null) {
                shopByNameLower.put(s.getName().trim().toLowerCase(Locale.ROOT), s);
            }
        }

        Map<String, List<Parcel>> parcelsByShopKey = new LinkedHashMap<>();
        for (Shop s : shops) {
            if (s.getName() != null) {
                parcelsByShopKey.put(s.getName().trim().toLowerCase(Locale.ROOT), new ArrayList<>());
            }
        }
        for (Parcel p : allParcels) {
            if (p.getStatus() == ParcelStatus.CANCELLED || p.getShopName() == null || p.getShopName().isBlank()) {
                continue;
            }
            String key = p.getShopName().trim().toLowerCase(Locale.ROOT);
            parcelsByShopKey.computeIfAbsent(key, ignored -> new ArrayList<>()).add(p);
        }

        String q = search != null && !search.isBlank() ? search.trim().toLowerCase(Locale.ROOT) : null;
        List<ShopAccountSummaryResponse> result = new ArrayList<>();

        for (Map.Entry<String, List<Parcel>> entry : parcelsByShopKey.entrySet()) {
            Shop shop = shopByNameLower.get(entry.getKey());
            List<Parcel> shopParcels = entry.getValue();
            if (shop == null && shopParcels.stream().noneMatch(p -> p.getPaymentType() == PaymentType.ACCOUNT)) {
                continue;
            }

            String displayName = shop != null ? shop.getName() : shopParcels.get(0).getShopName();
            if (q != null) {
                boolean match = displayName.toLowerCase(Locale.ROOT).contains(q)
                        || (shop != null && shop.getArea() != null && shop.getArea().toLowerCase(Locale.ROOT).contains(q))
                        || (shop != null && shop.getPhone() != null && shop.getPhone().toLowerCase(Locale.ROOT).contains(q));
                if (!match) continue;
            }

            result.add(buildSummary(shop, displayName, shopParcels));
        }

        result.sort(Comparator.comparing(ShopAccountSummaryResponse::outstandingBalance, Comparator.reverseOrder())
                .thenComparing(ShopAccountSummaryResponse::shopName, String.CASE_INSENSITIVE_ORDER));
        return result;
    }

    @Transactional(readOnly = true)
    public ShopStatementResponse getShopStatement(Long shopIdOrNull, String shopNameOpt) {
        Shop shop = shopIdOrNull != null && shopIdOrNull > 0
                ? shopRepository.findById(shopIdOrNull).orElseThrow(() -> new ResourceNotFoundException("Shop not found: " + shopIdOrNull))
                : null;
        String resolvedName = shop != null ? shop.getName() : normalizeBlank(shopNameOpt);
        if (resolvedName == null) {
            throw new BadRequestException("shopId or shopName is required.");
        }
        String key = resolvedName.trim().toLowerCase(Locale.ROOT);
        if (shop == null) {
            shop = shopRepository.findAllByOrderByNameAsc().stream()
                    .filter(s -> s.getName() != null && s.getName().trim().toLowerCase(Locale.ROOT).equals(key))
                    .findFirst()
                    .orElse(null);
        }

        List<Parcel> matchingParcels = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED)
                .filter(p -> p.getShopName() != null && p.getShopName().trim().toLowerCase(Locale.ROOT).equals(key))
                .toList();

        ShopAccountSummaryResponse summary = buildSummary(shop, shop != null ? shop.getName() : resolvedName, matchingParcels);

        List<ShopAccountParcelItem> accountParcelItems = matchingParcels.stream()
                .filter(p -> p.getPaymentType() == PaymentType.ACCOUNT)
                .map(p -> {
                    BigDecimal expected = safe(p.getAmount());
                    BigDecimal paid = resolvePaid(p);
                    BigDecimal out = expected.subtract(paid).max(BigDecimal.ZERO);
                    CollectionStatus colStatus = computeCollectionStatus(expected, paid);
                    return new ShopAccountParcelItem(
                            p.getParcelNo(),
                            p.getTrackingNumber(),
                            p.getArea(),
                            p.getBoxCount(),
                            expected,
                            paid,
                            out,
                            colStatus,
                            p.getStatus(),
                            p.getBookedDate()
                    );
                })
                .toList();

        List<ShopPayment> payments = shop != null
                ? shopPaymentRepository.findByShopIdOrderByPaidAtDescIdDesc(shop.getId())
                : shopPaymentRepository.findAllByOrderByPaidAtDescIdDesc().stream()
                        .filter(sp -> sp.getShopName() != null && sp.getShopName().trim().toLowerCase(Locale.ROOT).equals(key))
                        .toList();

        List<ShopPaymentHistoryItem> history = payments.stream()
                .map(sp -> new ShopPaymentHistoryItem(
                        sp.getId(),
                        sp.getPaymentRef(),
                        sp.getShopId(),
                        sp.getShopName(),
                        sp.getAmount(),
                        sp.getPaymentMode(),
                        sp.getNotes(),
                        sp.getRecordedByName(),
                        sp.getPaidAt(),
                        allocationRepository.findByShopPaymentId(sp.getId()).stream()
                                .map(a -> new ShopAllocationItem(a.getParcelNo(), a.getAllocatedAmount()))
                                .toList()
                ))
                .toList();

        return new ShopStatementResponse(summary, accountParcelItems, history);
    }

    @Transactional
    public synchronized ShopStatementResponse recordShopPayment(ShopPaymentRequest req) {
        if (req == null) {
            throw new BadRequestException("Shop payment payload is required.");
        }
        String idemKey = normalizeBlank(req.idempotencyKey());
        if (idemKey != null) {
            Optional<ShopPayment> existing = shopPaymentRepository.findByIdempotencyKey(idemKey);
            if (existing.isPresent()) {
                return getShopStatement(existing.get().getShopId(), existing.get().getShopName());
            }
        }

        if (req.amount() == null || req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment amount must be greater than 0.");
        }
        if (req.paymentMode() == null) {
            throw new BadRequestException("Payment mode (CASH, UPI, CARD, BANK_TRANSFER, OTHER) is required.");
        }

        Shop shop = null;
        if (req.shopId() != null && req.shopId() > 0) {
            shop = shopRepository.findById(req.shopId())
                    .orElseThrow(() -> new ResourceNotFoundException("Shop not found: " + req.shopId()));
        } else if (normalizeBlank(req.shopName()) != null) {
            String targetLower = req.shopName().trim().toLowerCase(Locale.ROOT);
            shop = shopRepository.findAllByOrderByNameAsc().stream()
                    .filter(s -> s.getName() != null && s.getName().trim().toLowerCase(Locale.ROOT).equals(targetLower))
                    .findFirst()
                    .orElse(null);
        }

        String shopName = shop != null ? shop.getName() : normalizeBlank(req.shopName());
        if (shopName == null) {
            throw new BadRequestException("shopId or shopName is required.");
        }
        final String key = shopName.trim().toLowerCase(Locale.ROOT);

        Set<String> selectedParcelFilter = null;
        if (req.parcelNos() != null && !req.parcelNos().isEmpty()) {
            selectedParcelFilter = new HashSet<>();
            for (String pNo : req.parcelNos()) {
                if (pNo != null && !pNo.isBlank()) {
                    selectedParcelFilter.add(pNo.trim().toUpperCase(Locale.ROOT));
                }
            }
        }
        final Set<String> finalFilter = selectedParcelFilter;

        // Allocate oldest unpaid ACCOUNT parcels first (never touches TOPAY/PAID parcels)
        List<Parcel> eligibleParcels = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED)
                .filter(p -> p.getPaymentType() == PaymentType.ACCOUNT)
                .filter(p -> p.getShopName() != null && p.getShopName().trim().toLowerCase(Locale.ROOT).equals(key))
                .filter(p -> finalFilter == null || finalFilter.contains(p.getParcelNo().toUpperCase(Locale.ROOT)))
                .filter(p -> safe(p.getAmount()).subtract(resolvePaid(p)).compareTo(BigDecimal.ZERO) > 0)
                .sorted(Comparator.comparing(Parcel::getBookedDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Parcel::getParcelNo))
                .toList();

        if (eligibleParcels.isEmpty()) {
            throw new BadRequestException("No unpaid ACCOUNT parcels found for shop '" + shopName + "'.");
        }

        BigDecimal totalEligibleOutstanding = eligibleParcels.stream()
                .map(p -> safe(p.getAmount()).subtract(resolvePaid(p)).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (req.amount().compareTo(totalEligibleOutstanding) > 0) {
            throw new BadRequestException("Shop payment amount (Rs." + req.amount() + ") exceeds eligible ACCOUNT outstanding balance (Rs." + totalEligibleOutstanding + ").");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);

        ShopPayment shopPayment = new ShopPayment();
        shopPayment.setPaymentRef("SHP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT));
        shopPayment.setShopId(shop != null ? shop.getId() : 0L);
        shopPayment.setShopName(shopName);
        shopPayment.setAmount(req.amount());
        shopPayment.setPaymentMode(req.paymentMode());
        shopPayment.setIdempotencyKey(idemKey);
        shopPayment.setNotes(normalizeBlank(req.notes()) != null ? normalizeBlank(req.notes()) : "Shop ACCOUNT payment");
        shopPayment.setRecordedByUserId(actor != null ? actor.id() : null);
        shopPayment.setRecordedByName(actor != null ? actor.fullName() : "Admin");
        shopPayment.setPaidAt(now);
        ShopPayment savedShopPayment = shopPaymentRepository.save(shopPayment);

        BigDecimal remainingToAllocate = req.amount();
        List<String> allocatedSummaries = new ArrayList<>();

        for (Parcel parcel : eligibleParcels) {
            if (remainingToAllocate.compareTo(BigDecimal.ZERO) <= 0) {
                break;
            }
            BigDecimal expected = safe(parcel.getAmount());
            BigDecimal currentPaid = resolvePaid(parcel);
            BigDecimal parcelOut = expected.subtract(currentPaid).max(BigDecimal.ZERO);
            if (parcelOut.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            BigDecimal alloc = remainingToAllocate.min(parcelOut);
            remainingToAllocate = remainingToAllocate.subtract(alloc);

            ShopPaymentAllocation allocation = new ShopPaymentAllocation();
            allocation.setShopPaymentId(savedShopPayment.getId());
            allocation.setParcelNo(parcel.getParcelNo());
            allocation.setAllocatedAmount(alloc);
            allocation.setCreatedAt(now);
            allocationRepository.save(allocation);

            PaymentTransaction tx = new PaymentTransaction();
            tx.setPaymentRef("PAY-" + parcel.getParcelNo() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
            tx.setParcelNo(parcel.getParcelNo());
            tx.setAmount(alloc);
            tx.setRefundedAmount(BigDecimal.ZERO);
            tx.setPaymentMode(req.paymentMode());
            tx.setPaymentStatus("SUCCESS");
            tx.setIdempotencyKey(idemKey != null ? idemKey + ":" + parcel.getParcelNo() : null);
            tx.setCollectedByUserId(actor != null ? actor.id() : null);
            tx.setCollectedByName(actor != null ? actor.fullName() : "Accounts");
            tx.setNotes("Shop ledger " + savedShopPayment.getPaymentRef() + " (" + shopName + ")");
            tx.setCollectedAt(now);
            paymentRepository.save(tx);

            BigDecimal nextPaid = currentPaid.add(alloc);
            parcel.setPaidAmount(nextPaid);
            parcel.setPaymentMode(req.paymentMode());
            parcel.setCollectionStatus(computeCollectionStatus(expected, nextPaid));
            parcel.setUpdatedAt(now);
            parcelRepository.save(parcel);

            allocatedSummaries.add(parcel.getParcelNo() + ":₹" + alloc);
        }

        auditService.record(
                "SHOP_PAYMENT_RECORDED",
                "SHOP",
                shopName,
                "Recorded Rs." + req.amount() + " (" + req.paymentMode() + ") for " + shopName + " -> " + String.join(", ", allocatedSummaries),
                "outstanding=" + totalEligibleOutstanding,
                "paid=" + req.amount() + ", outstanding=" + totalEligibleOutstanding.subtract(req.amount())
        );
        notificationService.notifyRole(
                "ADMIN",
                null,
                "Shop Payment Received",
                shopName + " paid Rs." + req.amount() + " via " + req.paymentMode() + ".",
                "PAYMENT"
        );

        return getShopStatement(shop != null ? shop.getId() : null, shopName);
    }

    @Transactional(readOnly = true)
    public BigDecimal computeTotalShopOutstanding() {
        return parcelRepository.findAll().stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED)
                .filter(p -> p.getPaymentType() == PaymentType.ACCOUNT)
                .map(p -> safe(p.getAmount()).subtract(resolvePaid(p)).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private ShopAccountSummaryResponse buildSummary(Shop shop, String name, List<Parcel> shopParcels) {
        long totalBookings = shopParcels.size();
        long accountCount = 0;
        BigDecimal totalAccountAmount = BigDecimal.ZERO;
        BigDecimal totalPaidAmount = BigDecimal.ZERO;
        BigDecimal outstandingBalance = BigDecimal.ZERO;

        for (Parcel p : shopParcels) {
            if (p.getPaymentType() == PaymentType.ACCOUNT) {
                accountCount++;
                BigDecimal exp = safe(p.getAmount());
                BigDecimal paid = resolvePaid(p);
                totalAccountAmount = totalAccountAmount.add(exp);
                totalPaidAmount = totalPaidAmount.add(paid);
                outstandingBalance = outstandingBalance.add(exp.subtract(paid).max(BigDecimal.ZERO));
            }
        }

        return new ShopAccountSummaryResponse(
                shop != null ? shop.getId() : 0L,
                name,
                shop != null ? shop.getArea() : (shopParcels.isEmpty() ? null : shopParcels.get(0).getArea()),
                shop != null ? shop.getPhone() : null,
                shop == null || shop.isActive(),
                totalBookings,
                accountCount,
                totalAccountAmount,
                totalPaidAmount,
                outstandingBalance
        );
    }

    private static BigDecimal resolvePaid(Parcel p) {
        return p.getPaidAmount() != null ? p.getPaidAmount() : BigDecimal.ZERO;
    }

    private static CollectionStatus computeCollectionStatus(BigDecimal total, BigDecimal paid) {
        if (total.compareTo(BigDecimal.ZERO) > 0 && paid.compareTo(total) >= 0) {
            return CollectionStatus.FULLY_COLLECTED;
        }
        if (paid.compareTo(BigDecimal.ZERO) > 0) {
            return CollectionStatus.PARTIALLY_COLLECTED;
        }
        return CollectionStatus.NOT_COLLECTED;
    }

    private static BigDecimal safe(BigDecimal val) {
        return val != null ? val : BigDecimal.ZERO;
    }

    private static String normalizeBlank(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
