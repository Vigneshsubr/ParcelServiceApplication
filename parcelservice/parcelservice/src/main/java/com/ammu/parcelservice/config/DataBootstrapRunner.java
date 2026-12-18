package com.ammu.parcelservice.config;

import com.ammu.parcelservice.entity.AreaRate;
import com.ammu.parcelservice.entity.CollectionStatus;
import com.ammu.parcelservice.entity.CompanySettings;
import com.ammu.parcelservice.entity.Customer;
import com.ammu.parcelservice.entity.DeliveryArea;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.ParcelStatusHistory;
import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentTransaction;
import com.ammu.parcelservice.entity.PaymentType;
import com.ammu.parcelservice.entity.ReceiptRecord;
import com.ammu.parcelservice.repository.AreaRateRepository;
import com.ammu.parcelservice.repository.CompanySettingsRepository;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.DeliveryAreaRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ParcelStatusHistoryRepository;
import com.ammu.parcelservice.repository.PaymentTransactionRepository;
import com.ammu.parcelservice.repository.ReceiptRecordRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Idempotent startup bootstrapper populating default settings, area rates, customer links,
 * tracking numbers, status history, receipts, and payment records for existing parcels.
 */
@Component
@Order(2)
public class DataBootstrapRunner implements ApplicationRunner {

    private static final DateTimeFormatter TRACK_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final CompanySettingsRepository settingsRepository;
    private final DeliveryAreaRepository areaRepository;
    private final AreaRateRepository rateRepository;
    private final ParcelRepository parcelRepository;
    private final CustomerRepository customerRepository;
    private final ParcelStatusHistoryRepository historyRepository;
    private final ReceiptRecordRepository receiptRepository;
    private final PaymentTransactionRepository paymentRepository;

    public DataBootstrapRunner(
            CompanySettingsRepository settingsRepository,
            DeliveryAreaRepository areaRepository,
            AreaRateRepository rateRepository,
            ParcelRepository parcelRepository,
            CustomerRepository customerRepository,
            ParcelStatusHistoryRepository historyRepository,
            ReceiptRecordRepository receiptRepository,
            PaymentTransactionRepository paymentRepository
    ) {
        this.settingsRepository = settingsRepository;
        this.areaRepository = areaRepository;
        this.rateRepository = rateRepository;
        this.parcelRepository = parcelRepository;
        this.customerRepository = customerRepository;
        this.historyRepository = historyRepository;
        this.receiptRepository = receiptRepository;
        this.paymentRepository = paymentRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        CompanySettings settings = settingsRepository.findById(1L).orElseGet(() -> {
            CompanySettings cs = new CompanySettings();
            cs.setId(1L);
            cs.setUpdatedAt(LocalDateTime.now());
            return settingsRepository.save(cs);
        });

        Map<String, String[]> defaultAreas = new LinkedHashMap<>();
        defaultAreas.put("Ammapet", new String[]{"AMP", "60.00"});
        defaultAreas.put("Shevapet", new String[]{"SHV", "60.00"});
        defaultAreas.put("Hasthampatti", new String[]{"HST", "70.00"});
        defaultAreas.put("Suramangalam", new String[]{"SRM", "65.00"});
        defaultAreas.put("Gugai", new String[]{"GUG", "60.00"});
        defaultAreas.put("Fairlands", new String[]{"FRL", "75.00"});
        defaultAreas.put("Omalur", new String[]{"OML", "80.00"});
        defaultAreas.put("Kadayampatti", new String[]{"KDP", "90.00"});
        defaultAreas.put("Pannapatti", new String[]{"PNP", "85.00"});
        defaultAreas.put("Chinna Tirupathi", new String[]{"CTP", "70.00"});
        defaultAreas.put("Tharamangalam", new String[]{"TRM", "85.00"});
        defaultAreas.put("Salem", new String[]{"SLM", "60.00"});
        defaultAreas.put("Madurai", new String[]{"MDU", "90.00"});
        defaultAreas.put("Coimbatore", new String[]{"CBE", "90.00"});
        defaultAreas.put("Bangalore", new String[]{"BLR", "100.00"});

        LocalDateTime now = LocalDateTime.now();
        for (Map.Entry<String, String[]> entry : defaultAreas.entrySet()) {
            ensureAreaAndRate(entry.getKey(), entry.getValue()[0], new BigDecimal(entry.getValue()[1]), now);
        }

        List<Parcel> parcels = parcelRepository.findAll();
        for (Parcel p : parcels) {
            boolean dirty = false;

            if (p.getTrackingNumber() == null || p.getTrackingNumber().isBlank()) {
                LocalDateTime booked = p.getBookedDate() != null ? p.getBookedDate() : now;
                String suffix = p.getParcelNo().replaceAll("[^0-9]", "");
                if (suffix.isEmpty()) {
                    suffix = p.getParcelNo();
                }
                p.setTrackingNumber("AMP" + booked.format(TRACK_DATE) + String.format("%03d", Integer.parseInt(suffix.length() > 3 ? suffix.substring(suffix.length() - 3) : suffix)));
                dirty = true;
            }

            if (p.getAreaId() == null && p.getArea() != null && !p.getArea().isBlank()) {
                DeliveryArea da = ensureAreaAndRate(p.getArea().trim(), makeAreaCode(p.getArea().trim()), new BigDecimal("70.00"), now);
                p.setAreaId(da.getId());
                dirty = true;
            }

            if (p.getUnitPricePerBox() == null && p.getAmount() != null && p.getBoxCount() != null && p.getBoxCount() > 0) {
                p.setUnitPricePerBox(p.getAmount().divide(BigDecimal.valueOf(p.getBoxCount()), 2, RoundingMode.HALF_UP));
                dirty = true;
            }

            if (p.getPaidAmount() == null) {
                if (p.getPaymentType() == PaymentType.PAID || (p.getPaymentType() == PaymentType.TOPAY && p.getPaymentMode() != null)) {
                    p.setPaidAmount(p.getAmount());
                } else {
                    p.setPaidAmount(BigDecimal.ZERO);
                }
                dirty = true;
            }

            if (p.getScheduledDeliveryDate() == null) {
                p.setScheduledDeliveryDate(p.getDeliveredDate() != null ? p.getDeliveredDate() : (p.getBookedDate() != null ? p.getBookedDate().toLocalDate() : now.toLocalDate()));
                dirty = true;
            }

            if (p.getCollectionStatus() == null) {
                BigDecimal total = p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO;
                BigDecimal paid = p.getPaidAmount() != null ? p.getPaidAmount() : BigDecimal.ZERO;
                if (paid.compareTo(total) >= 0 && total.compareTo(BigDecimal.ZERO) > 0) {
                    p.setCollectionStatus(CollectionStatus.FULLY_COLLECTED);
                } else if (paid.compareTo(BigDecimal.ZERO) > 0) {
                    p.setCollectionStatus(CollectionStatus.PARTIALLY_COLLECTED);
                } else {
                    p.setCollectionStatus(CollectionStatus.NOT_COLLECTED);
                }
                dirty = true;
            }

            if (p.getCustomerId() == null && p.getSenderPhone() != null && !p.getSenderPhone().isBlank()) {
                String cleanPhone = p.getSenderPhone().replaceAll("\\D", "");
                if (!cleanPhone.isBlank()) {
                    Customer c = customerRepository.findByPhone(cleanPhone).orElseGet(() -> {
                        Customer created = new Customer();
                        created.setName(p.getShopName());
                        created.setPhone(cleanPhone);
                        created.setArea(p.getArea());
                        created.setAddress(p.getReceiverAddr());
                        created.setActive(true);
                        created.setCreatedAt(now);
                        created.setUpdatedAt(now);
                        return customerRepository.save(created);
                    });
                    p.setCustomerId(c.getId());
                    dirty = true;
                }
            }

            if (dirty) {
                parcelRepository.save(p);
            }

            if (!historyRepository.existsByParcelNo(p.getParcelNo())) {
                LocalDateTime bookedTime = p.getBookedDate() != null ? p.getBookedDate() : now;
                addHistory(p.getParcelNo(), ParcelStatus.BOOKED, "Parcel booked at " + p.getShopName(), p.getArea(), "System", bookedTime);
                if (p.getStatus() == ParcelStatus.OUT || p.getStatus() == ParcelStatus.DELIVERED || p.getStatus() == ParcelStatus.RETURNED) {
                    addHistory(p.getParcelNo(), ParcelStatus.OUT,
                            p.getDeliveryBoy() != null ? "Out for delivery with " + p.getDeliveryBoy() : "Dispatched for delivery",
                            p.getArea(), p.getDeliveryBoy() != null ? p.getDeliveryBoy() : "System", bookedTime.plusHours(2));
                }
                if (p.getStatus() == ParcelStatus.DELIVERED) {
                    LocalDateTime delTime = p.getDeliveredDate() != null ? p.getDeliveredDate().atTime(17, 0) : bookedTime.plusHours(5);
                    addHistory(p.getParcelNo(), ParcelStatus.DELIVERED, "Parcel delivered to recipient", p.getArea(),
                            p.getDeliveryBoy() != null ? p.getDeliveryBoy() : "Staff", delTime);
                } else if (p.getStatus() == ParcelStatus.RETURNED) {
                    addHistory(p.getParcelNo(), ParcelStatus.RETURNED, "Parcel returned to hub", p.getArea(),
                            p.getDeliveryBoy() != null ? p.getDeliveryBoy() : "Staff", bookedTime.plusHours(6));
                }
            }

            if (receiptRepository.findByParcelNo(p.getParcelNo()).isEmpty()) {
                ReceiptRecord rr = new ReceiptRecord();
                rr.setParcelNo(p.getParcelNo());
                rr.setReceiptNumber("RCP-" + p.getParcelNo());
                rr.setIssuedBy("System");
                rr.setCompanyNameSnapshot(settings.getCompanyName());
                rr.setFooterSnapshot(settings.getReceiptFooter());
                rr.setCreatedAt(p.getBookedDate() != null ? p.getBookedDate() : now);
                receiptRepository.save(rr);
            }

            if ((p.getPaymentType() == PaymentType.PAID || (p.getPaymentType() == PaymentType.TOPAY && p.getPaymentMode() != null))
                    && paymentRepository.findByParcelNoOrderByCollectedAtDescIdDesc(p.getParcelNo()).isEmpty()) {
                PaymentTransaction tx = new PaymentTransaction();
                tx.setPaymentRef("PAY-" + p.getParcelNo() + "-1");
                tx.setParcelNo(p.getParcelNo());
                tx.setAmount(p.getAmount());
                tx.setPaymentMode(p.getPaymentMode() != null ? p.getPaymentMode() : PaymentMode.CASH);
                tx.setPaymentStatus("SUCCESS");
                tx.setCollectedByName(p.getDeliveryBoy() != null ? p.getDeliveryBoy() : "Booking Desk");
                tx.setNotes("Initial settlement");
                tx.setCollectedAt(p.getDeliveredDate() != null ? p.getDeliveredDate().atTime(17, 0) : (p.getBookedDate() != null ? p.getBookedDate() : now));
                paymentRepository.save(tx);
            }
        }
    }

    private DeliveryArea ensureAreaAndRate(String name, String preferredCode, BigDecimal price, LocalDateTime now) {
        DeliveryArea area = areaRepository.findByNameIgnoreCase(name).orElseGet(() -> {
            DeliveryArea da = new DeliveryArea();
            da.setName(name);
            String code = preferredCode;
            int suffix = 1;
            while (areaRepository.findByCodeIgnoreCase(code).isPresent()) {
                code = preferredCode.substring(0, Math.min(preferredCode.length(), 10)) + suffix++;
            }
            da.setCode(code);
            da.setActive(true);
            da.setCreatedAt(now);
            da.setUpdatedAt(now);
            return areaRepository.save(da);
        });

        if (rateRepository.findFirstByAreaIdAndActiveTrueOrderByEffectiveFromDescIdDesc(area.getId()).isEmpty()) {
            AreaRate rate = new AreaRate();
            rate.setAreaId(area.getId());
            rate.setAreaName(area.getName());
            rate.setPricePerBox(price);
            rate.setEffectiveFrom(now);
            rate.setActive(true);
            rate.setCreatedAt(now);
            rate.setUpdatedAt(now);
            rateRepository.save(rate);
        }
        return area;
    }

    private void addHistory(String parcelNo, ParcelStatus status, String remarks, String location, String by, LocalDateTime at) {
        ParcelStatusHistory h = new ParcelStatusHistory();
        h.setParcelNo(parcelNo);
        h.setStatus(status);
        h.setRemarks(remarks);
        h.setLocation(location);
        h.setUpdatedByName(by);
        h.setCreatedAt(at);
        historyRepository.save(h);
    }

    private static String makeAreaCode(String name) {
        String clean = name.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
        if (clean.length() >= 3) {
            return clean.substring(0, 3);
        }
        return clean.isEmpty() ? "ARE" : clean;
    }
}
