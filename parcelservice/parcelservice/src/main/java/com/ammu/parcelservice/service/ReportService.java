package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AdminCatalogDto.StaffResponse;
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
import com.ammu.parcelservice.dto.DeliveryConfirmationDto.HandoverResponse;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.entity.DriverHandover;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentRefund;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.DriverHandoverRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.PaymentRefundRepository;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Generates reconciled daily reports, Admin/Customer/Staff mobile dashboards,
 * analytics charts, and CSV/Excel exports directly from transaction tables.
 */
@Service
public class ReportService {

    private static final DateTimeFormatter SHORT_DAY_FMT = DateTimeFormatter.ofPattern("MMM dd");

    private final ParcelRepository parcelRepository;
    private final CustomerRepository customerRepository;
    private final StaffProfileRepository staffRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final PaymentRefundRepository refundRepository;
    private final DriverHandoverRepository handoverRepository;
    private final StaffService staffService;

    public ReportService(
            ParcelRepository parcelRepository,
            CustomerRepository customerRepository,
            StaffProfileRepository staffRepository,
            PaymentTransactionRepository paymentRepository,
            PaymentRefundRepository refundRepository,
            DriverHandoverRepository handoverRepository,
            StaffService staffService
    ) {
        this.parcelRepository = parcelRepository;
        this.customerRepository = customerRepository;
        this.staffRepository = staffRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.handoverRepository = handoverRepository;
        this.staffService = staffService;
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

        for (Parcel parcel : dayParcels) {
            if (parcel.getStatus() == ParcelStatus.CANCELLED) {
                continue;
            }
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
        }

        // Compute collections from immutable payment transactions (not single-mode parcel fields)
        BigDecimal cashTotal = BigDecimal.ZERO;
        BigDecimal upiTotal = BigDecimal.ZERO;
        Map<String, StaffAccumulator> staffCashMap = new LinkedHashMap<>();

        for (PaymentTransaction tx : paymentRepository.findAll()) {
            if (!isCompletedTxStatus(tx.getPaymentStatus())) {
                continue;
            }
            LocalDate colDay = toLocalDate(tx.getCollectedAt());
            if (!targetDate.equals(colDay)) {
                continue;
            }
            BigDecimal netAmt = netTxAmount(tx);
            if (tx.getPaymentMode() == PaymentMode.CASH) {
                cashTotal = cashTotal.add(netAmt);
                String staff = tx.getCollectedByName() != null && !tx.getCollectedByName().isBlank()
                        ? tx.getCollectedByName().trim()
                        : "Booking Counter";
                staffCashMap.computeIfAbsent(staff, ignored -> new StaffAccumulator()).add(netAmt);
            } else if (tx.getPaymentMode() == PaymentMode.UPI) {
                upiTotal = upiTotal.add(netAmt);
            }
        }

        List<StaffCashSummary> cashByStaff = toStaffSummaries(staffCashMap);
        ShopPendingResult shopPendingResult = computeShopPending();
        List<ParcelResponse> undelivered = parcelRepository
                .findAllByOrderByBookedDateDescParcelNoDesc()
                .stream()
                .filter(p -> p.getStatus() == ParcelStatus.BOOKED
                        || p.getStatus() == ParcelStatus.FAILED
                        || p.getStatus() == ParcelStatus.PICKED_UP
                        || p.getStatus() == ParcelStatus.IN_TRANSIT
                        || p.getStatus() == ParcelStatus.OUT
                        || p.getStatus() == ParcelStatus.RETURN_REJECTED)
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
        LocalDate to = toDate != null ? toDate : LocalDate.now();
        LocalDate from = fromDate != null ? fromDate : to.minusDays(6);
        if (from.isAfter(to)) {
            throw new BadRequestException("'from' date cannot be after 'to' date.");
        }

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);

        List<Parcel> allNonCancelled = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED)
                .toList();

        List<Parcel> parcelsInRange = allNonCancelled.stream()
                .filter(p -> isInRange(toLocalDate(p.getBookedDate()), from, to))
                .toList();

        long todaysBookings = allNonCancelled.stream()
                .filter(p -> today.equals(toLocalDate(p.getBookedDate())))
                .count();
        long totalBookingsInRange = parcelsInRange.size();

        long deliveredCount = 0;
        long pendingCount = 0;
        long failedCount = 0;
        Map<String, Long> statusCounts = new LinkedHashMap<>();
        for (ParcelStatus st : List.of(
                ParcelStatus.BOOKED,
                ParcelStatus.PICKED_UP,
                ParcelStatus.IN_TRANSIT,
                ParcelStatus.OUT,
                ParcelStatus.FAILED,
                ParcelStatus.DELIVERED,
                ParcelStatus.RETURN_REQUESTED,
                ParcelStatus.RETURN_APPROVED,
                ParcelStatus.RETURN_REJECTED,
                ParcelStatus.RETURN_IN_TRANSIT,
                ParcelStatus.RETURNED_TO_SENDER,
                ParcelStatus.RETURNED)) {
            statusCounts.put(st.name(), 0L);
        }

        Map<String, GroupAccumulator> areaMap = new LinkedHashMap<>();
        Map<String, GroupAccumulator> shopMap = new LinkedHashMap<>();

        for (Parcel p : parcelsInRange) {
            ParcelStatus st = p.getStatus() != null ? p.getStatus() : ParcelStatus.BOOKED;
            statusCounts.computeIfPresent(st.name(), (k, v) -> v + 1);
            if (st == ParcelStatus.DELIVERED) {
                deliveredCount++;
            } else if (st == ParcelStatus.FAILED) {
                failedCount++;
            } else if (st == ParcelStatus.BOOKED || st == ParcelStatus.PICKED_UP || st == ParcelStatus.IN_TRANSIT || st == ParcelStatus.OUT || st == ParcelStatus.RETURN_REJECTED) {
                pendingCount++;
            }

            String areaName = p.getArea() != null && !p.getArea().isBlank() ? p.getArea().trim() : "Unassigned";
            areaMap.computeIfAbsent(areaName, ignored -> new GroupAccumulator()).add(safeAmount(p.getAmount()));

            String shopName = p.getShopName() != null && !p.getShopName().isBlank() ? p.getShopName().trim() : "Walk-in";
            shopMap.computeIfAbsent(shopName, ignored -> new GroupAccumulator()).add(safeAmount(p.getAmount()));
        }

        BigDecimal cashTotal = BigDecimal.ZERO;
        BigDecimal upiTotal = BigDecimal.ZERO;
        BigDecimal cardTotal = BigDecimal.ZERO;
        BigDecimal otherTotal = BigDecimal.ZERO;
        Map<String, StaffAccumulator> staffCashMap = new LinkedHashMap<>();

        BigDecimal monthlyGross = BigDecimal.ZERO;

        for (PaymentTransaction tx : paymentRepository.findAll()) {
            if (!isCompletedTxStatus(tx.getPaymentStatus())) {
                continue;
            }
            LocalDate day = toLocalDate(tx.getCollectedAt());
            if (day == null) {
                continue;
            }
            BigDecimal grossAmt = safeAmount(tx.getAmount());
            if (isInRange(day, monthStart, today)) {
                monthlyGross = monthlyGross.add(grossAmt);
            }
            if (isInRange(day, from, to)) {
                if (tx.getPaymentMode() == PaymentMode.CASH) {
                    cashTotal = cashTotal.add(grossAmt);
                    String staffName = tx.getCollectedByName() != null && !tx.getCollectedByName().isBlank()
                            ? tx.getCollectedByName().trim()
                            : "Booking Desk";
                    staffCashMap.computeIfAbsent(staffName, ignored -> new StaffAccumulator()).add(grossAmt);
                } else if (tx.getPaymentMode() == PaymentMode.UPI) {
                    upiTotal = upiTotal.add(grossAmt);
                } else if (tx.getPaymentMode() == PaymentMode.CARD) {
                    cardTotal = cardTotal.add(grossAmt);
                } else {
                    otherTotal = otherTotal.add(grossAmt);
                }
            }
        }

        BigDecimal grossCollection = cashTotal.add(upiTotal).add(cardTotal).add(otherTotal);

        BigDecimal totalRefunds = BigDecimal.ZERO;
        BigDecimal monthlyRefunds = BigDecimal.ZERO;
        for (PaymentRefund r : refundRepository.findAllByOrderByCreatedAtDescIdDesc()) {
            LocalDate day = toLocalDate(r.getCreatedAt());
            if (day == null) continue;
            BigDecimal rAmt = safeAmount(r.getRefundAmount());
            if (isInRange(day, monthStart, today)) {
                monthlyRefunds = monthlyRefunds.add(rAmt);
            }
            if (isInRange(day, from, to)) {
                totalRefunds = totalRefunds.add(rAmt);
            }
        }

        BigDecimal netCollection = grossCollection.subtract(totalRefunds);
        BigDecimal monthlyRevenue = monthlyGross.subtract(monthlyRefunds);

        BigDecimal verifiedHandedOver = BigDecimal.ZERO;
        BigDecimal unverifiedHandedOver = BigDecimal.ZERO;
        for (DriverHandover dh : handoverRepository.findAllByOrderByHandoverDateDescHandoverTimestampDesc()) {
            if (!isInRange(dh.getHandoverDate(), from, to)) {
                continue;
            }
            BigDecimal amt = safeAmount(dh.getAmountHandover());
            if ("VERIFIED".equalsIgnoreCase(dh.getStatus())) {
                verifiedHandedOver = verifiedHandedOver.add(amt);
            } else if (dh.getStatus() == null || "UNVERIFIED".equalsIgnoreCase(dh.getStatus())) {
                unverifiedHandedOver = unverifiedHandedOver.add(amt);
            }
        }
        BigDecimal driverCashBalance = cashTotal.subtract(verifiedHandedOver);

        BigDecimal pendingPaymentsTotal = allNonCancelled.stream()
                .filter(p -> p.getPaymentType() != PaymentType.REFUNDED)
                .map(p -> safeAmount(p.getAmount()).subtract(safeCollectedAmount(p)).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        ShopPendingResult shopPendingResult = computeShopPending();

        List<DailyCountPoint> last7Days = new ArrayList<>();
        LocalDate chartStart = to.minusDays(6);
        for (int i = 0; i < 7; i++) {
            LocalDate d = chartStart.plusDays(i);
            long cnt = 0;
            BigDecimal amt = BigDecimal.ZERO;
            for (Parcel p : allNonCancelled) {
                if (d.equals(toLocalDate(p.getBookedDate()))) {
                    cnt++;
                    amt = amt.add(safeAmount(p.getAmount()));
                }
            }
            last7Days.add(new DailyCountPoint(d, d.format(SHORT_DAY_FMT), cnt, amt));
        }

        List<StatusSplitPoint> statusSplit = statusCounts.entrySet().stream()
                .filter(e -> e.getValue() > 0)
                .map(e -> new StatusSplitPoint(e.getKey(), e.getValue()))
                .toList();

        List<PaymentModePoint> modePoints = new ArrayList<>();
        modePoints.add(new PaymentModePoint("CASH", cashTotal));
        modePoints.add(new PaymentModePoint("UPI", upiTotal));
        modePoints.add(new PaymentModePoint("CARD", cardTotal));
        if (otherTotal.compareTo(BigDecimal.ZERO) > 0) {
            modePoints.add(new PaymentModePoint("OTHER", otherTotal));
        }

        List<AreaParcelPoint> areaPoints = areaMap.entrySet().stream()
                .map(e -> new AreaParcelPoint(e.getKey(), e.getValue().count, e.getValue().amount))
                .sorted(Comparator.comparingLong(AreaParcelPoint::count).reversed())
                .toList();

        List<TopShopPoint> topShops = shopMap.entrySet().stream()
                .map(e -> new TopShopPoint(e.getKey(), e.getValue().count, e.getValue().amount))
                .sorted(Comparator.comparingLong(TopShopPoint::count).reversed()
                        .thenComparing(TopShopPoint::amount, Comparator.reverseOrder()))
                .limit(5)
                .toList();

        return new DashboardReportResponse(
                from,
                to,
                todaysBookings,
                totalBookingsInRange,
                deliveredCount,
                pendingCount,
                failedCount,
                grossCollection,
                totalRefunds,
                netCollection,
                netCollection,
                cashTotal,
                upiTotal,
                cardTotal,
                otherTotal,
                shopPendingResult.total,
                verifiedHandedOver,
                unverifiedHandedOver,
                driverCashBalance,
                last7Days,
                statusSplit,
                modePoints,
                areaPoints,
                topShops,
                toStaffSummaries(staffCashMap),
                shopPendingResult.items,
                allNonCancelled.size(),
                customerRepository.count(),
                pendingPaymentsTotal,
                monthlyRevenue
        );
    }

    @Transactional(readOnly = true)
    public List<HandoverResponse> listHandovers(LocalDate fromDate, LocalDate toDate) {
        LocalDate to = toDate != null ? toDate : LocalDate.now();
        LocalDate from = fromDate != null ? fromDate : to.minusDays(30);
        return handoverRepository.findAllByOrderByHandoverDateDescHandoverTimestampDesc().stream()
                .filter(dh -> isInRange(dh.getHandoverDate(), from, to))
                .map(dh -> new HandoverResponse(
                        dh.getId(),
                        dh.getHandoverRef(),
                        dh.getDriverId(),
                        dh.getDriverName(),
                        dh.getHandoverDate(),
                        dh.getAmountHandover(),
                        dh.getStatus() != null ? dh.getStatus() : "UNVERIFIED",
                        dh.getNotes(),
                        dh.getRecordedByName(),
                        dh.getVerifiedByName(),
                        dh.getVerifiedAt(),
                        dh.getVerificationNotes(),
                        dh.getHandoverTimestamp()
                ))
                .toList();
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
        long todaysBookings = all.stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED && today.equals(toLocalDate(p.getBookedDate())))
                .count();
        long pendingDeliveries = all.stream()
                .filter(p -> "ADMIN".equalsIgnoreCase(user.role())
                        || (user.id() != null && user.id().equals(p.getAssignedStaffUserId()))
                        || (p.getDeliveryBoy() != null && p.getDeliveryBoy().equalsIgnoreCase(staffName)))
                .filter(p -> p.getStatus() == ParcelStatus.BOOKED || p.getStatus() == ParcelStatus.FAILED
                        || p.getStatus() == ParcelStatus.PICKED_UP || p.getStatus() == ParcelStatus.IN_TRANSIT
                        || p.getStatus() == ParcelStatus.OUT || p.getStatus() == ParcelStatus.RETURN_REJECTED)
                .count();
        long deliveredTodayOrMine = all.stream()
                .filter(p -> "ADMIN".equalsIgnoreCase(user.role())
                        || (user.id() != null && user.id().equals(p.getAssignedStaffUserId()))
                        || (p.getDeliveryBoy() != null && p.getDeliveryBoy().equalsIgnoreCase(staffName)))
                .filter(p -> p.getStatus() == ParcelStatus.DELIVERED)
                .count();

        BigDecimal cashToday = BigDecimal.ZERO;
        BigDecimal totalToday = BigDecimal.ZERO;
        for (PaymentTransaction tx : paymentRepository.findAll()) {
            if (!isCompletedTxStatus(tx.getPaymentStatus())) continue;
            if (tx.getCollectedAt() == null || !today.equals(tx.getCollectedAt().toLocalDate())) continue;
            boolean mineTx = "ADMIN".equalsIgnoreCase(user.role())
                    || (user.id() != null && user.id().equals(tx.getCollectedByUserId()))
                    || (tx.getCollectedByName() != null && tx.getCollectedByName().equalsIgnoreCase(staffName));
            if (mineTx) {
                BigDecimal netAmt = netTxAmount(tx);
                totalToday = totalToday.add(netAmt);
                if (tx.getPaymentMode() == PaymentMode.CASH) {
                    cashToday = cashToday.add(netAmt);
                }
            }
        }

        List<ParcelResponse> recent = all.stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED)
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
        return exportReportCsv(fromDate, toDate, "parcels");
    }

    @Transactional(readOnly = true)
    public String exportReportCsv(LocalDate fromDate, LocalDate toDate, String type) {
        LocalDate to = toDate != null ? toDate : LocalDate.now();
        LocalDate from = fromDate != null ? fromDate : to.minusDays(30);
        String cleanType = type != null ? type.trim().toLowerCase(Locale.ROOT) : "parcels";
        StringBuilder sb = new StringBuilder("\uFEFF");

        switch (cleanType) {
            case "delivery" -> {
                sb.append("Parcel No,Tracking Number,Booked Date,Scheduled Date,Delivered Date,Shop,Area,Status,Expected Amount,Paid Amount,Outstanding Amount,Collection Status,Delivery Staff,Failure Reason\n");
                for (Parcel p : parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc()) {
                    if (p.getStatus() == ParcelStatus.CANCELLED) continue;
                    LocalDate refDay = p.getDeliveredDate() != null ? p.getDeliveredDate() : toLocalDate(p.getBookedDate());
                    if (!isInRange(refDay, from, to)) continue;
                    BigDecimal expected = safeAmount(p.getAmount());
                    BigDecimal paid = safeCollectedAmount(p);
                    BigDecimal out = expected.subtract(paid).max(BigDecimal.ZERO);
                    sb.append(csv(p.getParcelNo())).append(',')
                      .append(csv(p.getTrackingNumber())).append(',')
                      .append(csv(p.getBookedDate() != null ? p.getBookedDate().toString() : "")).append(',')
                      .append(csv(p.getScheduledDeliveryDate() != null ? p.getScheduledDeliveryDate().toString() : "")).append(',')
                      .append(csv(p.getDeliveredDate() != null ? p.getDeliveredDate().toString() : "")).append(',')
                      .append(csv(p.getShopName())).append(',')
                      .append(csv(p.getArea())).append(',')
                      .append(csv(p.getStatus().name())).append(',')
                      .append(expected).append(',')
                      .append(paid).append(',')
                      .append(out).append(',')
                      .append(csv(p.getCollectionStatus() != null ? p.getCollectionStatus().name() : "")).append(',')
                      .append(csv(p.getDeliveryBoy())).append(',')
                      .append(csv(p.getFailureReason()))
                      .append('\n');
                }
            }
            case "collection" -> {
                sb.append("Payment Ref,Parcel No,Collected At,Payment Mode,Status,Gross Amount,Refunded Amount,Net Amount,Collected By,Notes\n");
                for (PaymentTransaction tx : paymentRepository.findAllByOrderByCollectedAtDescIdDesc()) {
                    LocalDate d = toLocalDate(tx.getCollectedAt());
                    if (!isInRange(d, from, to)) continue;
                    sb.append(csv(tx.getPaymentRef())).append(',')
                      .append(csv(tx.getParcelNo())).append(',')
                      .append(csv(tx.getCollectedAt() != null ? tx.getCollectedAt().toString() : "")).append(',')
                      .append(csv(tx.getPaymentMode() != null ? tx.getPaymentMode().name() : "")).append(',')
                      .append(csv(tx.getPaymentStatus())).append(',')
                      .append(safeAmount(tx.getAmount())).append(',')
                      .append(safeAmount(tx.getRefundedAmount())).append(',')
                      .append(netTxAmount(tx)).append(',')
                      .append(csv(tx.getCollectedByName())).append(',')
                      .append(csv(tx.getNotes()))
                      .append('\n');
                }
            }
            case "handover" -> {
                sb.append("Handover Ref,Handover Date,Driver Name,Amount Handed Over,Status,Recorded By,Verified By,Verified At,Notes\n");
                for (HandoverResponse h : listHandovers(from, to)) {
                    sb.append(csv(h.handoverRef())).append(',')
                      .append(csv(h.handoverDate() != null ? h.handoverDate().toString() : "")).append(',')
                      .append(csv(h.driverName())).append(',')
                      .append(safeAmount(h.amountHandover())).append(',')
                      .append(csv(h.status())).append(',')
                      .append(csv(h.recordedByName())).append(',')
                      .append(csv(h.verifiedByName())).append(',')
                      .append(csv(h.verifiedAt() != null ? h.verifiedAt().toString() : "")).append(',')
                      .append(csv(h.notes()))
                      .append('\n');
                }
            }
            case "shop-pending" -> {
                sb.append("Shop Name,Unpaid ACCOUNT Parcels,Pending Amount\n");
                for (ShopPendingSummary item : computeShopPending().items) {
                    sb.append(csv(item.shopName())).append(',')
                      .append(item.parcelCount()).append(',')
                      .append(safeAmount(item.pendingAmount()))
                      .append('\n');
                }
            }
            case "refunds" -> {
                sb.append("Refund Ref,Payment ID,Parcel No,Refund Amount,Reason,Refunded By,Created At\n");
                for (PaymentRefund r : refundRepository.findAllByOrderByCreatedAtDescIdDesc()) {
                    if (!isInRange(toLocalDate(r.getCreatedAt()), from, to)) continue;
                    sb.append(csv(r.getRefundRef())).append(',')
                      .append(r.getPaymentId()).append(',')
                      .append(csv(r.getParcelNo())).append(',')
                      .append(safeAmount(r.getRefundAmount())).append(',')
                      .append(csv(r.getReason())).append(',')
                      .append(csv(r.getRefundedByName())).append(',')
                      .append(csv(r.getCreatedAt() != null ? r.getCreatedAt().toString() : ""))
                      .append('\n');
                }
            }
            case "staff" -> {
                sb.append("Staff Code,Name,Phone,Assigned Count,Delivered Count,Cash Collected,UPI Collected,Card Collected,Other Collected,Net Total Collected\n");
                for (StaffResponse st : staffService.listStaff(true)) {
                    sb.append(csv(st.staffCode())).append(',')
                      .append(csv(st.name())).append(',')
                      .append(csv(st.phone())).append(',')
                      .append(st.assignedCount()).append(',')
                      .append(st.deliveredCount()).append(',')
                      .append(safeAmount(st.collectedCash())).append(',')
                      .append(safeAmount(st.collectedUpi())).append(',')
                      .append(safeAmount(st.collectedCard())).append(',')
                      .append(safeAmount(st.collectedOther())).append(',')
                      .append(safeAmount(st.collectedTotal()))
                      .append('\n');
                }
            }
            default -> {
                sb.append("Parcel No,Tracking Number,Booked Date,Shop Name,Delivery Shop,Area,Receiver Address,Phone,Boxes,Amount,Paid Amount,Outstanding Amount,Payment Type,Payment Mode,Collection Status,Status,Delivery Staff\n");
                for (Parcel p : parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc()) {
                    LocalDate booked = toLocalDate(p.getBookedDate());
                    if (booked != null && (booked.isBefore(from) || booked.isAfter(to))) continue;
                    BigDecimal expected = safeAmount(p.getAmount());
                    BigDecimal paid = safeCollectedAmount(p);
                    BigDecimal out = expected.subtract(paid).max(BigDecimal.ZERO);
                    sb.append(csv(p.getParcelNo())).append(',')
                      .append(csv(p.getTrackingNumber())).append(',')
                      .append(csv(p.getBookedDate() != null ? p.getBookedDate().toString() : "")).append(',')
                      .append(csv(p.getShopName())).append(',')
                      .append(csv(p.getDeliveryShop())).append(',')
                      .append(csv(p.getArea())).append(',')
                      .append(csv(p.getReceiverAddr())).append(',')
                      .append(csv(p.getSenderPhone())).append(',')
                      .append(p.getBoxCount() != null ? p.getBoxCount() : 1).append(',')
                      .append(expected).append(',')
                      .append(paid).append(',')
                      .append(out).append(',')
                      .append(csv(p.getPaymentType() != null ? p.getPaymentType().name() : "")).append(',')
                      .append(csv(p.getPaymentMode() != null ? p.getPaymentMode().name() : "")).append(',')
                      .append(csv(p.getCollectionStatus() != null ? p.getCollectionStatus().name() : "")).append(',')
                      .append(csv(p.getStatus() != null ? p.getStatus().name() : "")).append(',')
                      .append(csv(p.getDeliveryBoy()))
                      .append('\n');
                }
            }
        }
        return sb.toString();
    }

    private ShopPendingResult computeShopPending() {
        List<Parcel> accountParcels = parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(p -> p.getStatus() != ParcelStatus.CANCELLED)
                .filter(p -> p.getPaymentType() == PaymentType.ACCOUNT)
                .toList();

        Map<String, GroupAccumulator> shopMap = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Parcel parcel : accountParcels) {
            BigDecimal outstanding = safeAmount(parcel.getAmount())
                    .subtract(safeCollectedAmount(parcel))
                    .max(BigDecimal.ZERO);
            if (outstanding.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            total = total.add(outstanding);
            String shop = parcel.getShopName() != null && !parcel.getShopName().isBlank() ? parcel.getShopName() : "Unknown Shop";
            shopMap.computeIfAbsent(shop, ignored -> new GroupAccumulator()).add(outstanding);
        }

        List<ShopPendingSummary> items = shopMap.entrySet().stream()
                .map(entry -> new ShopPendingSummary(entry.getKey(), entry.getValue().count, entry.getValue().amount))
                .sorted(Comparator.comparing(ShopPendingSummary::pendingAmount).reversed())
                .toList();

        return new ShopPendingResult(total, items);
    }

    private static BigDecimal netTxAmount(PaymentTransaction tx) {
        return safeAmount(tx.getAmount()).subtract(safeAmount(tx.getRefundedAmount())).max(BigDecimal.ZERO);
    }

    private static boolean isCompletedTxStatus(String status) {
        return "SUCCESS".equalsIgnoreCase(status)
                || "PARTIALLY_REFUNDED".equalsIgnoreCase(status)
                || "REFUNDED".equalsIgnoreCase(status);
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

    private static boolean isInRange(LocalDate value, LocalDate from, LocalDate to) {
        return value != null && !value.isBefore(from) && !value.isAfter(to);
    }

    private static BigDecimal safeAmount(BigDecimal val) {
        return val != null ? val : BigDecimal.ZERO;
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
