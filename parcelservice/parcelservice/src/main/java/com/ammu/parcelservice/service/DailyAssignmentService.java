package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.DailyAssignmentDto.AssignDateRequest;
import com.ammu.parcelservice.dto.DailyAssignmentDto.DailyAssignmentOverviewResponse;
import com.ammu.parcelservice.dto.DailyAssignmentDto.DailyAssignmentRecordDto;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.entity.DailyStaffAssignment;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelAssignment;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.DailyStaffAssignmentRepository;
import com.ammu.parcelservice.repository.ParcelAssignmentRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Admin-only Daily Staff Assignment: One date = One active staff member = All eligible parcels for that date.
 */
@Service
public class DailyAssignmentService {

    private final DailyStaffAssignmentRepository dailyAssignmentRepository;
    private final StaffProfileRepository staffRepository;
    private final ParcelRepository parcelRepository;
    private final ParcelAssignmentRepository parcelAssignmentRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public DailyAssignmentService(
            DailyStaffAssignmentRepository dailyAssignmentRepository,
            StaffProfileRepository staffRepository,
            ParcelRepository parcelRepository,
            ParcelAssignmentRepository parcelAssignmentRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.dailyAssignmentRepository = dailyAssignmentRepository;
        this.staffRepository = staffRepository;
        this.parcelRepository = parcelRepository;
        this.parcelAssignmentRepository = parcelAssignmentRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public DailyAssignmentOverviewResponse getOverview(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        DailyStaffAssignment active = dailyAssignmentRepository
                .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(targetDate)
                .orElse(null);

        List<ParcelResponse> eligible = findEligibleParcelsForDate(targetDate).stream()
                .map(ParcelResponse::from)
                .toList();

        List<DailyAssignmentRecordDto> history = dailyAssignmentRepository
                .findAllByOrderByAssignmentDateDescCreatedAtDescIdDesc()
                .stream()
                .map(DailyAssignmentService::toDto)
                .toList();

        return new DailyAssignmentOverviewResponse(
                targetDate,
                active != null ? toDto(active) : null,
                eligible.size(),
                eligible,
                history
        );
    }

    @Transactional
    public DailyAssignmentOverviewResponse assignDateToStaff(AssignDateRequest req) {
        if (req == null || req.staffId() == null) {
            throw new BadRequestException("Select an active staff member to assign.");
        }
        LocalDate targetDate = req.date() != null ? req.date() : LocalDate.now();
        StaffProfile staff = staffRepository.findById(req.staffId())
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found: " + req.staffId()));
        if (!staff.isActive()) {
            throw new BadRequestException("Staff member '" + staff.getName() + "' is inactive. Select an active staff member.");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);

        String previousStaff = null;
        for (DailyStaffAssignment prev : dailyAssignmentRepository.findByAssignmentDateOrderByCreatedAtDescIdDesc(targetDate)) {
            if (prev.isActive()) {
                previousStaff = prev.getStaffName();
                prev.setActive(false);
                dailyAssignmentRepository.save(prev);
            }
        }

        List<Parcel> eligibleParcels = findEligibleParcelsForDate(targetDate);
        for (Parcel p : eligibleParcels) {
            p.setDeliveryBoy(staff.getName());
            p.setAssignedStaffUserId(staff.getUserId());
            if (p.getScheduledDeliveryDate() == null) {
                p.setScheduledDeliveryDate(targetDate);
            }
            p.setUpdatedAt(now);
            parcelRepository.save(p);

            for (ParcelAssignment oldPa : parcelAssignmentRepository.findByParcelNoOrderByAssignedAtDescIdDesc(p.getParcelNo())) {
                if (oldPa.isActive()) {
                    oldPa.setActive(false);
                    parcelAssignmentRepository.save(oldPa);
                }
            }
            ParcelAssignment pa = new ParcelAssignment();
            pa.setParcelNo(p.getParcelNo());
            pa.setDeliveryBoy(staff.getName());
            pa.setStaffUserId(staff.getUserId());
            pa.setAssignedBy(actor != null ? actor.fullName() : "Admin");
            pa.setActive(true);
            pa.setAssignedAt(now);
            parcelAssignmentRepository.save(pa);
        }

        DailyStaffAssignment record = new DailyStaffAssignment();
        record.setAssignmentDate(targetDate);
        record.setStaffId(staff.getId());
        record.setStaffUserId(staff.getUserId());
        record.setStaffName(staff.getName());
        record.setAssignedByUserId(actor != null ? actor.id() : null);
        record.setAssignedByName(actor != null ? actor.fullName() : "Admin");
        record.setAssignedParcelCount(eligibleParcels.size());
        record.setNotes(normalizeBlank(req.notes()) != null
                ? normalizeBlank(req.notes())
                : (previousStaff != null ? "Reassigned from " + previousStaff : "Daily date assignment"));
        record.setActive(true);
        record.setCreatedAt(now);
        dailyAssignmentRepository.save(record);

        if (staff.getUserId() != null) {
            notificationService.notifyUser(
                    staff.getUserId(),
                    null,
                    "Daily Deliveries Assigned (" + targetDate + ")",
                    eligibleParcels.size() + " eligible parcel(s) assigned to you for " + targetDate + ".",
                    "ASSIGNMENT"
            );
        }

        auditService.record(
                previousStaff != null ? "DAILY_STAFF_REASSIGNED" : "DAILY_STAFF_ASSIGNED",
                "DAILY_ASSIGNMENT",
                targetDate.toString(),
                "Assigned " + eligibleParcels.size() + " eligible parcels for " + targetDate + " to " + staff.getName(),
                previousStaff,
                staff.getName() + " (" + eligibleParcels.size() + " parcels)"
        );

        return getOverview(targetDate);
    }

    public List<Parcel> findEligibleParcelsForDate(LocalDate targetDate) {
        LocalDate today = LocalDate.now();
        boolean isToday = targetDate.equals(today);
        return parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(DailyAssignmentService::isEligibleForDelivery)
                .filter(p -> {
                    LocalDate scheduled = p.getScheduledDeliveryDate();
                    LocalDate booked = p.getBookedDate() != null ? p.getBookedDate().toLocalDate() : null;
                    if (targetDate.equals(scheduled) || (scheduled == null && targetDate.equals(booked))) {
                        return true;
                    }
                    return isToday && (scheduled == null || !scheduled.isAfter(targetDate));
                })
                .toList();
    }

    public static boolean isEligibleForDelivery(Parcel p) {
        ParcelStatus st = p.getStatus();
        return st == ParcelStatus.BOOKED
                || st == ParcelStatus.FAILED
                || st == ParcelStatus.PICKED_UP
                || st == ParcelStatus.IN_TRANSIT
                || st == ParcelStatus.OUT;
    }

    private static DailyAssignmentRecordDto toDto(DailyStaffAssignment d) {
        return new DailyAssignmentRecordDto(
                d.getId(),
                d.getAssignmentDate(),
                d.getStaffId(),
                d.getStaffUserId(),
                d.getStaffName(),
                d.getAssignedByName(),
                d.getAssignedParcelCount() != null ? d.getAssignedParcelCount() : 0,
                d.getNotes(),
                d.isActive(),
                d.getCreatedAt()
        );
    }

    private static String normalizeBlank(String raw) {
        if (raw == null) return null;
        String t = raw.trim();
        return t.isEmpty() ? null : t;
    }
}
