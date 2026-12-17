package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.DailyReportResponse;
import com.ammu.parcelservice.dto.DailyReportResponse.ShopPendingSummary;
import com.ammu.parcelservice.dto.DailyReportResponse.StaffCashSummary;
import com.ammu.parcelservice.dto.DashboardReportResponse;
import com.ammu.parcelservice.dto.DashboardReportResponse.AreaParcelPoint;
import com.ammu.parcelservice.dto.DashboardReportResponse.DailyCountPoint;
import com.ammu.parcelservice.dto.DashboardReportResponse.PaymentModePoint;
import com.ammu.parcelservice.dto.DashboardReportResponse.RoleDashboardSummary;
import com.ammu.parcelservice.dto.DashboardReportResponse.StatusSplitPoint;
import com.ammu.parcelservice.dto.DashboardReportResponse.TopShopPoint;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Generates daily reports, role-scoped dashboard KPIs, analytics charts, and CSV/Excel exports.
 */
@Service
public class ReportService {

    private static final DateTimeFormatter SHORT_DAY_FMT = DateTimeFormatter.ofPattern("MMM dd");

    private final ParcelRepository parcelRepository;
    private final CustomerRepository customerRepository;
    private final StaffProfileRepository staffRepository;
    private final PaymentTransactionRepository paymentRepository;

    public ReportService(
            ParcelRepository parcelRepository,
            CustomerRepository customerRepository,
            StaffProfileRepository staffRepository,
            PaymentTransactionRepository paymentRepository
    ) {
        this.parcelRepository = parcelRepository;
        this.customerRepository = customerRepository;
        this.staffRepository = staffRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public DailyReportResponse getDailyReport(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        List<Parcel> dayParcels = parcelRepository.findForDailyReport(
                targetDate.atStartOfDay(),
                targetDate.plusDays(1).atStartOfDay(),
                targetDate
        );

        long bookedCount = 0;
        long outCount = 0;
        long deliveredCount = 0;
        long returnedCount = 0;

        BigDecimal cashTotal = BigDecimal.ZERO;
        BigDecimal upiTotal = BigDecimal.ZERO;
        Map<String, StaffAccumulator> staffCashMap = new LinkedHashMap<>();

        for (Parcel parcel : dayParcels) {
            LocalDate bookedDay = toLocalDate(parcel.getBookedDate());
            if (targetDate.equals(bookedDay)) {
                if (parcel.getStatus() == ParcelStatus.BOOKED
                        || parcel.getStatus() == ParcelStatus.PICKED_UP
                        || parcel.getStatus() == ParcelStatus.IN_TRANSIT) {
                    bookedCount++;
                } else if (parcel.getStatus() == ParcelStatus.OUT) {
                    outCount++;
                } else if (parcel.getStatus() == ParcelStatus.RETURNED) {
                    returnedCount++;
                }
            }
            if (parcel.getStatus() == ParcelStatus.DELIVERED && targetDate.equals(parcel.getDeliveredDate())) {
                deliveredCount++;
            }

            if (parcel.getPaymentMode() != null
                    && parcel.getStatus() != ParcelStatus.CANCELLED
                    && parcel.getPaymentType() != PaymentType.REFUNDED
                    && targetDate.equals(resolveCollectionDate(parcel))) {
                BigDecimal amount = safeCollectedAmount(parcel);
                if (parcel.getPaymentMode() == PaymentMode.CASH) {
                    cashTotal = cashTotal.add(amount);
                    String staff = resolveStaffName(parcel);
                    staffCashMap.computeIfAbsent(staff, ignored -> new StaffAccumulator()).add(amount);
                } else if (parcel.getPaymentMode() == PaymentMode.UPI) {
                    upiTotal = upiTotal.add(amount);
                }
            }
        }

        List<StaffCashSummary> cashByStaff = toStaffSummaries(staffCashMap);
        ShopPendingResult shopPendingResult = computeShopPending();
        List<ParcelResponse> undelivered = parcelRepository
                .findAllByOrderByBookedDateDescParcelNoDesc()
                .stream()
                .filter(p -> p.getStatus() != ParcelStatus.DELIVERED && p.getStatus() != ParcelStatus.CANCELLED)
                .map(ParcelResponse::from)
                .toList();

        return new DailyReportResponse(
                targetDate,
                dayParcels.size(),
                bookedCount,
                outCount,
                deliveredCount,
                returnedCount,
                cashTotal,
                upiTotal,
                shopPendingResult.total,
                undelivered.size(),
                cashByStaff,
                shopPendingResult.items,
                undelivered
        );
    }

    @Transactional(readOnly = true)
    public DashboardReportResponse getDashboardReport(LocalDate fromDate, LocalDate toDate) {
        LocalDate today = LocalDate.now();
        LocalDate to = toDate != null ? toDate : today;
        LocalDate from = fromDate != null ? fromDate : to;

        if (from.isAfter(to)) {
            throw new BadRequestException("'from' date must be on or before 'to' date.");
        }

        List<Parcel> allParcels = parcelRepository.findAll();

        long todaysBookings = 0;
        long deliveredCount = 0;
        long pendingCount = 0;

        BigDecimal cashTotal = BigDecimal.ZERO;
        BigDecimal upiTotal = BigDecimal.ZERO;
        BigDecimal pendingPaymentsTotal = BigDecimal.ZERO;
        BigDecimal monthlyRevenue = BigDecimal.ZERO;
        LocalDate monthStart = today.withDayOfMonth(1);

        EnumMap<ParcelStatus, Long> statusCounts = new EnumMap<>(ParcelStatus.class);
        for (ParcelStatus s : ParcelStatus.values()) {
            statusCounts.put(s, 0L);
        }

        Map<String, GroupAccumulator> areaMap = new LinkedHashMap<>();
        Map<String, GroupAccumulator> shopCountMap = new LinkedHashMap<>();
        Map<String, StaffAccumulator> staffCashMap = new LinkedHashMap<>();

        LocalDate sevenDaysStart = to.minusDays(6);
        Map<LocalDate, GroupAccumulator> last7Map = new LinkedHashMap<>();
        for (int i = 0; i < 7; i++) {
            last7Map.put(sevenDaysStart.plusDays(i), new GroupAccumulator());
        }

        for (Parcel parcel : allParcels) {
            BigDecimal amount = safeAmount(parcel.getAmount());
            LocalDate booked = toLocalDate(parcel.getBookedDate());

            if (today.equals(booked)) {
                todaysBookings++;
            }

            if (parcel.getStatus() != ParcelStatus.CANCELLED && parcel.getPaymentType() != PaymentType.REFUNDED) {
                BigDecimal paid = safeCollectedAmount(parcel);
                BigDecimal bal = amount.subtract(paid).max(BigDecimal.ZERO);
                pendingPaymentsTotal = pendingPaymentsTotal.add(bal);
                if (booked != null && !booked.isBefore(monthStart) && !booked.isAfter(today)) {
                    monthlyRevenue = monthlyRevenue.add(paid);
                }
            }

            if (booked != null && !booked.isBefore(sevenDaysStart) && !booked.isAfter(to)) {
                GroupAccumulator dayAcc = last7Map.get(booked);
                if (dayAcc != null) {
                    dayAcc.add(amount);
                }
            }

            boolean inRangeByBooking = isInRange(booked, from, to);
            boolean inRangeByDelivery = isInRange(parcel.getDeliveredDate(), from, to);

            if (inRangeByBooking) {
                statusCounts.put(parcel.getStatus(), statusCounts.get(parcel.getStatus()) + 1);
                if (parcel.getStatus() == ParcelStatus.BOOKED
                        || parcel.getStatus() == ParcelStatus.PICKED_UP
                        || parcel.getStatus() == ParcelStatus.IN_TRANSIT
                        || parcel.getStatus() == ParcelStatus.OUT) {
                    pendingCount++;
                }
                String areaKey = (parcel.getArea() != null && !parcel.getArea().isBlank())
                        ? parcel.getArea().trim()
                        : "Other";
                areaMap.computeIfAbsent(areaKey, ignored -> new GroupAccumulator()).add(amount);

                String shopKey = (parcel.getShopName() != null && !parcel.getShopName().isBlank())
                        ? parcel.getShopName().trim()
                        : "Unknown";
                shopCountMap.computeIfAbsent(shopKey, ignored -> new GroupAccumulator()).add(amount);
            }

            if (parcel.getStatus() == ParcelStatus.DELIVERED && (inRangeByDelivery || (parcel.getDeliveredDate() == null && inRangeByBooking))) {
                deliveredCount++;
            }

            if (parcel.getPaymentMode() != null
                    && parcel.getStatus() != ParcelStatus.CANCELLED
                    && parcel.getPaymentType() != PaymentType.REFUNDED
                    && isInRange(resolveCollectionDate(parcel), from, to)) {
                BigDecimal collAmt = safeCollectedAmount(parcel);
                if (parcel.getPaymentMode() == PaymentMode.CASH) {
                    cashTotal = cashTotal.add(collAmt);
                    staffCashMap.computeIfAbsent(resolveStaffName(parcel), ignored -> new StaffAccumulator()).add(collAmt);
                } else if (parcel.getPaymentMode() == PaymentMode.UPI) {
                    upiTotal = upiTotal.add(collAmt);
                }
            }
        }

        List<DailyCountPoint> last7DaysBookings = new ArrayList<>();
        for (Map.Entry<LocalDate, GroupAccumulator> entry : last7Map.entrySet()) {
            last7DaysBookings.add(new DailyCountPoint(
                    entry.getKey(),
                    entry.getKey().format(SHORT_DAY_FMT),
                    entry.getValue().count,
                    entry.getValue().amount
            ));
        }

        List<StatusSplitPoint> statusSplit = new ArrayList<>();
        for (ParcelStatus s : ParcelStatus.values()) {
            statusSplit.add(new StatusSplitPoint(s.name(), statusCounts.get(s)));
        }

        List<PaymentModePoint> cashVsUpi = List.of(
                new PaymentModePoint("CASH", cashTotal),
                new PaymentModePoint("UPI", upiTotal)
        );

        List<AreaParcelPoint> areaWiseParcels = areaMap.entrySet().stream()
                .map(e -> new AreaParcelPoint(e.getKey(), e.getValue().count, e.getValue().amount))
                .sorted(Comparator.comparingLong(AreaParcelPoint::count).reversed()
                        .thenComparing(AreaParcelPoint::area))
                .toList();

        List<TopShopPoint> topShops = shopCountMap.entrySet().stream()
                .map(e -> new TopShopPoint(e.getKey(), e.getValue().count, e.getValue().amount))
                .sorted(Comparator.comparingLong(TopShopPoint::count).reversed()
                        .thenComparing(TopShopPoint::amount, Comparator.reverseOrder()))
                .limit(5)
                .toList();

        ShopPendingResult shopPendingResult = computeShopPending();

        return new DashboardReportResponse(
                from,
                to,
                todaysBookings,
                deliveredCount,
                pendingCount,
                cashTotal.add(upiTotal),
                cashTotal,
                upiTotal,
                shopPendingResult.total,
                last7DaysBookings,
                statusSplit,
                cashVsUpi,
                areaWiseParcels,
                topShops,
                toStaffSummaries(staffCashMap),
                shopPendingResult.items,
                allParcels.size(),
                customerRepository.count(),
                pendingPaymentsTotal,
                monthlyRevenue
        );
    }

    @Transactional(readOnly = true)
    public RoleDashboardSummary getRoleDashboardSummary() {
        AuthUserResponse user = AuthContextHolder.get();
        LocalDate today = LocalDate.now();
        if (user == null) {
            return new RoleDashboardSummary("GUEST", 0, 0, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, List.of());
        }

        if ("CUSTOMER".equalsIgnoreCase(user.role())) {
            String phone = user.phone() != null ? user.phone().replaceAll("\\D", "") : null;
            List<Parcel> mine = parcelRepository.findForCustomerScope(
                    user.customerId() != null ? user.customerId() : -1L,
                    phone,
                    user.id() != null ? user.id() : -1L
            );
            long active = mine.stream()
                    .filter(p -> p.getStatus() != ParcelStatus.DELIVERED && p.getStatus() != ParcelStatus.RETURNED && p.getStatus() != ParcelStatus.CANCELLED)
                    .count();
            long delivered = mine.stream().filter(p -> p.getStatus() == ParcelStatus.DELIVERED).count();
            BigDecimal pendingPay = mine.stream()
                    .filter(p -> p.getStatus() != ParcelStatus.CANCELLED && p.getPaymentType() != PaymentType.REFUNDED)
                    .map(p -> safeAmount(p.getAmount()).subtract(safeCollectedAmount(p)).max(BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return new RoleDashboardSummary(
                    "CUSTOMER",
                    active,
                    delivered,
                    mine.stream().filter(p -> today.equals(toLocalDate(p.getBookedDate()))).count(),
                    active,
                    pendingPay,
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    mine.stream().limit(6).map(ParcelResponse::from).toList()
            );
        }

        String staffName = staffRepository.findByUserId(user.id())
                .map(StaffProfile::getName)
                .orElse(user.fullName());

        List<Parcel> all = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc();
        long todaysBookings = all.stream().filter(p -> today.equals(toLocalDate(p.getBookedDate()))).count();
        long pendingDeliveries = all.stream()
                .filter(p -> "ADMIN".equalsIgnoreCase(user.role()) || (p.getDeliveryBoy() != null && p.getDeliveryBoy().equalsIgnoreCase(staffName)))
                .filter(p -> p.getStatus() != ParcelStatus.DELIVERED && p.getStatus() != ParcelStatus.RETURNED && p.getStatus() != ParcelStatus.CANCELLED)
                .count();
        long deliveredTodayOrMine = all.stream()
                .filter(p -> "ADMIN".equalsIgnoreCase(user.role()) || (p.getDeliveryBoy() != null && p.getDeliveryBoy().equalsIgnoreCase(staffName)))
                .filter(p -> p.getStatus() == ParcelStatus.DELIVERED)
                .count();

        BigDecimal cashToday = BigDecimal.ZERO;
        BigDecimal totalToday = BigDecimal.ZERO;
        for (PaymentTransaction tx : paymentRepository.findAll()) {
            if (!"SUCCESS".equalsIgnoreCase(tx.getPaymentStatus())) continue;
            if (!today.equals(tx.getCollectedAt().toLocalDate())) continue;
            boolean mineTx = "ADMIN".equalsIgnoreCase(user.role())
                    || (user.id() != null && user.id().equals(tx.getCollectedByUserId()))
                    || (tx.getCollectedByName() != null && tx.getCollectedByName().equalsIgnoreCase(staffName));
            if (mineTx) {
                totalToday = totalToday.add(tx.getAmount());
                if (tx.getPaymentMode() == PaymentMode.CASH) {
                    cashToday = cashToday.add(tx.getAmount());
                }
            }
        }

        List<ParcelResponse> recent = all.stream()
                .filter(p -> "ADMIN".equalsIgnoreCase(user.role())
                        || (p.getDeliveryBoy() != null && p.getDeliveryBoy().equalsIgnoreCase(staffName))
                        || (user.id() != null && user.id().equals(p.getCreatedByUserId())))
                .limit(8)
                .map(ParcelResponse::from)
                .toList();

        return new RoleDashboardSummary(
                user.role(),
                pendingDeliveries,
                deliveredTodayOrMine,
                todaysBookings,
                pendingDeliveries,
                BigDecimal.ZERO,
                cashToday,
                totalToday,
                recent
        );
    }

    @Transactional(readOnly = true)
    public String exportParcelsCsv(LocalDate fromDate, LocalDate toDate) {
        LocalDate from = fromDate != null ? fromDate : LocalDate.now().minusDays(30);
        LocalDate to = toDate != null ? toDate : LocalDate.now();
        List<Parcel> rows = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(p -> {
                    LocalDate booked = toLocalDate(p.getBookedDate());
                    return booked == null || (!booked.isBefore(from) && !booked.isAfter(to));
                })
                .toList();

        StringBuilder sb = new StringBuilder("\uFEFF");
        sb.append("Parcel No,Tracking Number,Booked Date,Shop Name,Delivery Shop,Area,Receiver Address,Phone,Boxes,Amount,Paid Amount,Payment Type,Payment Mode,Status,Delivery Staff\n");
        for (Parcel p : rows) {
            sb.append(csv(p.getParcelNo())).append(',')
              .append(csv(p.getTrackingNumber())).append(',')
              .append(csv(p.getBookedDate() != null ? p.getBookedDate().toString() : "")).append(',')
              .append(csv(p.getShopName())).append(',')
              .append(csv(p.getDeliveryShop())).append(',')
              .append(csv(p.getArea())).append(',')
              .append(csv(p.getReceiverAddr())).append(',')
              .append(csv(p.getSenderPhone())).append(',')
              .append(p.getBoxCount() != null ? p.getBoxCount() : 1).append(',')
              .append(safeAmount(p.getAmount())).append(',')
              .append(safeCollectedAmount(p)).append(',')
              .append(csv(p.getPaymentType() != null ? p.getPaymentType().name() : "")).append(',')
              .append(csv(p.getPaymentMode() != null ? p.getPaymentMode().name() : "")).append(',')
              .append(csv(p.getStatus() != null ? p.getStatus().name() : "")).append(',')
              .append(csv(p.getDeliveryBoy()))
              .append('\n');
        }
        return sb.toString();
    }

    private ShopPendingResult computeShopPending() {
        List<Parcel> unpaidAccountParcels = parcelRepository.findByPaymentTypeAndPaymentModeIsNullAndStatusNot(
                PaymentType.ACCOUNT,
                ParcelStatus.RETURNED
        );
        Map<String, GroupAccumulator> shopMap = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Parcel parcel : unpaidAccountParcels) {
            if (parcel.getStatus() == ParcelStatus.CANCELLED) continue;
            BigDecimal amount = safeAmount(parcel.getAmount()).subtract(safeCollectedAmount(parcel)).max(BigDecimal.ZERO);
            total = total.add(amount);
            shopMap.computeIfAbsent(parcel.getShopName(), ignored -> new GroupAccumulator()).add(amount);
        }

        List<ShopPendingSummary> items = shopMap.entrySet().stream()
                .map(entry -> new ShopPendingSummary(entry.getKey(), entry.getValue().count, entry.getValue().amount))
                .sorted(Comparator.comparing(ShopPendingSummary::pendingAmount).reversed())
                .toList();

        return new ShopPendingResult(total, items);
    }

    private static BigDecimal safeCollectedAmount(Parcel parcel) {
        if (parcel.getPaidAmount() != null) {
            return parcel.getPaidAmount();
        }
        if (parcel.getPaymentType() == PaymentType.PAID || (parcel.getPaymentType() == PaymentType.TOPAY && parcel.getPaymentMode() != null)) {
            return safeAmount(parcel.getAmount());
        }
        return BigDecimal.ZERO;
    }

    private static List<StaffCashSummary> toStaffSummaries(Map<String, StaffAccumulator> staffCashMap) {
        return staffCashMap.entrySet().stream()
                .map(entry -> new StaffCashSummary(entry.getKey(), entry.getValue().count, entry.getValue().amount))
                .sorted(Comparator.comparing(StaffCashSummary::cashAmount).reversed())
                .toList();
    }

    private static String resolveStaffName(Parcel parcel) {
        return parcel.getDeliveryBoy() != null && !parcel.getDeliveryBoy().isBlank()
                ? parcel.getDeliveryBoy().trim()
                : "Booking Counter";
    }

    private static boolean isInRange(LocalDate value, LocalDate from, LocalDate to) {
        return value != null && !value.isBefore(from) && !value.isAfter(to);
    }

    private static BigDecimal safeAmount(BigDecimal val) {
        return val != null ? val : BigDecimal.ZERO;
    }

    private LocalDate resolveCollectionDate(Parcel parcel) {
        LocalDate bookedDay = toLocalDate(parcel.getBookedDate());
        if (parcel.getPaymentType() == PaymentType.PAID) {
            return bookedDay;
        }
        return parcel.getDeliveredDate() != null ? parcel.getDeliveredDate() : bookedDay;
    }

    private static LocalDate toLocalDate(LocalDateTime dateTime) {
        return dateTime != null ? dateTime.toLocalDate() : null;
    }

    private static String csv(String v) {
        if (v == null) return "";
        String escaped = v.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }

    private record ShopPendingResult(BigDecimal total, List<ShopPendingSummary> items) {
    }

    private static final class StaffAccumulator {
        private long count = 0;
        private BigDecimal amount = BigDecimal.ZERO;

        private void add(BigDecimal value) {
            count++;
            amount = amount.add(value);
        }
    }

    private static final class GroupAccumulator {
        private long count = 0;
        private BigDecimal amount = BigDecimal.ZERO;

        private void add(BigDecimal value) {
            count++;
            amount = amount.add(value);
        }
    }
}
