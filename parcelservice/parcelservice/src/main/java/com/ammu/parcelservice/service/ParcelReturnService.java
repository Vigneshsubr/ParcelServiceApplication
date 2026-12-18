package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.ParcelReturnDto.FailedReturnParcelItem;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReschedulePayload;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnDecisionPayload;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnProgressPayload;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnRequestHistoryDto;
import com.ammu.parcelservice.dto.ParcelReturnDto.ReturnRequestPayload;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.entity.DailyStaffAssignment;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelReturnRequest;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.ParcelStatusHistory;
import com.ammu.parcelservice.entity.StaffProfile;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ForbiddenException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.DailyStaffAssignmentRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ParcelReturnRequestRepository;
import com.ammu.parcelservice.repository.ParcelStatusHistoryRepository;
import com.ammu.parcelservice.repository.StaffProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Coordinates Failed delivery review, Admin reschedule, Staff return requests,
 * Admin return approval/rejection (with saved reasons), and Staff return transit completion.
 * Never auto-refunds payments.
 */
@Service
public class ParcelReturnService {

    private static final Set<ParcelStatus> FAILED_RETURN_STATUSES = Set.of(
            ParcelStatus.FAILED,
            ParcelStatus.RETURN_REQUESTED,
            ParcelStatus.RETURN_APPROVED,
            ParcelStatus.RETURN_REJECTED,
            ParcelStatus.RETURN_IN_TRANSIT,
            ParcelStatus.RETURNED_TO_SENDER,
            ParcelStatus.RETURNED
    );

    private final ParcelRepository parcelRepository;
    private final ParcelReturnRequestRepository returnRepository;
    private final ParcelStatusHistoryRepository historyRepository;
    private final DailyStaffAssignmentRepository dailyAssignmentRepository;
    private final StaffProfileRepository staffRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public ParcelReturnService(
            ParcelRepository parcelRepository,
            ParcelReturnRequestRepository returnRepository,
            ParcelStatusHistoryRepository historyRepository,
            DailyStaffAssignmentRepository dailyAssignmentRepository,
            StaffProfileRepository staffRepository,
            NotificationService notificationService,
            AuditService auditService
    ) {
        this.parcelRepository = parcelRepository;
        this.returnRepository = returnRepository;
        this.historyRepository = historyRepository;
        this.dailyAssignmentRepository = dailyAssignmentRepository;
        this.staffRepository = staffRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<FailedReturnParcelItem> listFailedAndReturns(String statusFilter) {
        AuthUserResponse actor = AuthContextHolder.get();
        boolean isStaff = actor != null && "STAFF".equalsIgnoreCase(actor.role());
        String staffName = isStaff ? resolveStaffName(actor) : null;

        ParcelStatus filterStatus = null;
        if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter.trim())) {
            try {
                filterStatus = ParcelStatus.valueOf(statusFilter.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid status filter '" + statusFilter + "'.");
            }
        }
        final ParcelStatus targetStatus = filterStatus;

        return parcelRepository.findAllByOrderByBookedDateDescParcelNoDesc().stream()
                .filter(p -> FAILED_RETURN_STATUSES.contains(p.getStatus())
                        || (p.getRescheduleCount() != null && p.getRescheduleCount() > 0 && p.getStatus() == ParcelStatus.BOOKED))
                .filter(p -> targetStatus == null || p.getStatus() == targetStatus)
                .filter(p -> {
                    if (!isStaff) return true;
                    return isAssignedOrRequestedByStaff(p, actor, staffName);
                })
                .map(p -> new FailedReturnParcelItem(
                        ParcelResponse.from(p),
                        returnRepository.findByParcelNoOrderByCreatedAtDescIdDesc(p.getParcelNo())
                                .stream()
                                .map(ParcelReturnService::toDto)
                                .toList()
                ))
                .toList();
    }

    @Transactional
    public FailedReturnParcelItem requestReturn(String parcelNoOrTracking, ReturnRequestPayload payload) {
        String reason = normalizeBlank(payload != null ? payload.reason() : null);
        if (reason == null) {
            throw new BadRequestException("Return reason is required when requesting a return.");
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        AuthUserResponse actor = AuthContextHolder.get();
        enforceStaffParcelAccess(parcel, actor);

        if (parcel.getStatus() != ParcelStatus.FAILED && parcel.getStatus() != ParcelStatus.RETURN_REJECTED) {
            throw new BadRequestException("Only FAILED or RETURN_REJECTED parcels can request return (current status: " + parcel.getStatus() + ").");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        String requester = actor != null ? actor.fullName() : resolveStaffName(parcel);
        String fullReason = normalizeBlank(payload.notes()) != null ? reason + " — " + payload.notes().trim() : reason;

        ParcelReturnRequest req = new ParcelReturnRequest();
        req.setParcelNo(parcel.getParcelNo());
        req.setStatus("RETURN_REQUESTED");
        req.setReason(fullReason);
        req.setRequestedByUserId(actor != null ? actor.id() : null);
        req.setRequestedByName(requester);
        req.setRequestedAt(now);
        req.setUpdatedByName(requester);
        req.setCreatedAt(now);
        returnRepository.save(req);

        ParcelStatus prevStatus = parcel.getStatus();
        parcel.setStatus(ParcelStatus.RETURN_REQUESTED);
        parcel.setReturnReason(fullReason);
        parcel.setReturnRequestedBy(requester);
        parcel.setReturnRequestedAt(now);
        parcel.setReturnRejectionReason(null);
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        appendHistory(parcel.getParcelNo(), ParcelStatus.RETURN_REQUESTED, "Return requested: " + fullReason, parcel.getArea(), actor);
        auditService.record("RETURN_REQUESTED", "PARCEL", parcel.getParcelNo(),
                "Return requested by " + requester + ": " + fullReason,
                prevStatus.name(), "RETURN_REQUESTED");
        notificationService.notifyRole("ADMIN", parcel.getParcelNo(), "Return Approval Needed",
                parcel.getParcelNo() + " return requested by " + requester + " (" + reason + ").", "WARNING");

        return buildItem(parcel);
    }

    @Transactional
    public FailedReturnParcelItem approveReturn(String parcelNoOrTracking, ReturnDecisionPayload payload) {
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() != ParcelStatus.RETURN_REQUESTED && parcel.getStatus() != ParcelStatus.FAILED) {
            throw new BadRequestException("Cannot approve return in status " + parcel.getStatus() + ".");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);
        String adminName = actor != null ? actor.fullName() : "Admin";
        String notes = normalizeBlank(payload != null ? payload.notes() : null);

        ParcelReturnRequest latest = returnRepository
                .findFirstByParcelNoOrderByCreatedAtDescIdDesc(parcel.getParcelNo())
                .filter(r -> "RETURN_REQUESTED".equalsIgnoreCase(r.getStatus()))
                .orElse(null);

        if (latest == null) {
            latest = new ParcelReturnRequest();
            latest.setParcelNo(parcel.getParcelNo());
            latest.setReason(parcel.getFailureReason() != null ? parcel.getFailureReason() : "Admin approved return after failure");
            latest.setRequestedByUserId(parcel.getAssignedStaffUserId());
            latest.setRequestedByName(parcel.getDeliveryBoy() != null ? parcel.getDeliveryBoy() : adminName);
            latest.setRequestedAt(now);
            latest.setCreatedAt(now);
        }

        latest.setStatus("RETURN_APPROVED");
        latest.setReviewedByUserId(actor != null ? actor.id() : null);
        latest.setReviewedByName(adminName);
        latest.setReviewedAt(now);
        latest.setReviewNotes(notes);
        latest.setRejectionReason(null);
        latest.setUpdatedByName(adminName);
        returnRepository.save(latest);

        ParcelStatus prevStatus = parcel.getStatus();
        parcel.setStatus(ParcelStatus.RETURN_APPROVED);
        parcel.setReturnReviewedBy(adminName);
        parcel.setReturnReviewedAt(now);
        parcel.setReturnRejectionReason(null);
        if (parcel.getReturnReason() == null) {
            parcel.setReturnReason(latest.getReason());
        }
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        appendHistory(parcel.getParcelNo(), ParcelStatus.RETURN_APPROVED,
                "Return approved by " + adminName + (notes != null ? " (" + notes + ")" : ""),
                parcel.getArea(), actor);
        auditService.record("RETURN_APPROVED", "PARCEL", parcel.getParcelNo(),
                "Return approved by " + adminName + " (no automatic refund generated)",
                prevStatus.name(), "RETURN_APPROVED");

        if (latest.getRequestedByUserId() != null) {
            notificationService.notifyUser(latest.getRequestedByUserId(), parcel.getParcelNo(),
                    "Return Approved", "Admin approved return for " + parcel.getParcelNo() + ". Ready for Return Transit.", "PARCEL_UPDATE");
        } else if (parcel.getAssignedStaffUserId() != null) {
            notificationService.notifyUser(parcel.getAssignedStaffUserId(), parcel.getParcelNo(),
                    "Return Approved", "Admin approved return for " + parcel.getParcelNo() + ".", "PARCEL_UPDATE");
        }

        return buildItem(parcel);
    }

    @Transactional
    public FailedReturnParcelItem rejectReturn(String parcelNoOrTracking, ReturnDecisionPayload payload) {
        String rejectionReason = normalizeBlank(payload != null ? payload.reason() : null);
        if (rejectionReason == null) {
            throw new BadRequestException("Rejection reason is required when rejecting a return request.");
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() != ParcelStatus.RETURN_REQUESTED) {
            throw new BadRequestException("Only RETURN_REQUESTED parcels can be rejected (current status: " + parcel.getStatus() + ").");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);
        String adminName = actor != null ? actor.fullName() : "Admin";

        ParcelReturnRequest latest = returnRepository
                .findFirstByParcelNoOrderByCreatedAtDescIdDesc(parcel.getParcelNo())
                .orElseThrow(() -> new BadRequestException("No active return request found for " + parcel.getParcelNo()));

        latest.setStatus("RETURN_REJECTED");
        latest.setReviewedByUserId(actor != null ? actor.id() : null);
        latest.setReviewedByName(adminName);
        latest.setReviewedAt(now);
        latest.setRejectionReason(rejectionReason);
        latest.setReviewNotes(normalizeBlank(payload.notes()));
        latest.setUpdatedByName(adminName);
        returnRepository.save(latest);

        parcel.setStatus(ParcelStatus.RETURN_REJECTED);
        parcel.setReturnReviewedBy(adminName);
        parcel.setReturnReviewedAt(now);
        parcel.setReturnRejectionReason(rejectionReason);
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        appendHistory(parcel.getParcelNo(), ParcelStatus.RETURN_REJECTED,
                "Return rejected by " + adminName + ": " + rejectionReason, parcel.getArea(), actor);
        auditService.record("RETURN_REJECTED", "PARCEL", parcel.getParcelNo(),
                "Return rejected by " + adminName + ": " + rejectionReason,
                "RETURN_REQUESTED", "RETURN_REJECTED (" + rejectionReason + ")");

        if (latest.getRequestedByUserId() != null) {
            notificationService.notifyUser(latest.getRequestedByUserId(), parcel.getParcelNo(),
                    "Return Rejected", "Return rejected for " + parcel.getParcelNo() + ": " + rejectionReason, "WARNING");
        }

        return buildItem(parcel);
    }

    @Transactional
    public FailedReturnParcelItem rescheduleDelivery(String parcelNoOrTracking, ReschedulePayload payload) {
        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        if (parcel.getStatus() != ParcelStatus.FAILED && parcel.getStatus() != ParcelStatus.RETURN_REJECTED) {
            throw new BadRequestException("Only FAILED or RETURN_REJECTED parcels can be rescheduled (current: " + parcel.getStatus() + ").");
        }

        LocalDate nextDate = payload != null && payload.rescheduleDate() != null
                ? payload.rescheduleDate()
                : LocalDate.now().plusDays(1);
        if (nextDate.isBefore(LocalDate.now())) {
            throw new BadRequestException("Reschedule date cannot be in the past.");
        }

        AuthUserResponse actor = AuthContextHolder.get();
        LocalDateTime now = LocalDateTime.now().withNano(0);
        String adminName = actor != null ? actor.fullName() : "Admin";
        ParcelStatus prevStatus = parcel.getStatus();

        DailyStaffAssignment dateAssignment = dailyAssignmentRepository
                .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(nextDate)
                .orElse(null);

        parcel.setStatus(ParcelStatus.BOOKED);
        parcel.setScheduledDeliveryDate(nextDate);
        parcel.setRescheduleCount((parcel.getRescheduleCount() != null ? parcel.getRescheduleCount() : 0) + 1);
        if (dateAssignment != null) {
            parcel.setDeliveryBoy(dateAssignment.getStaffName());
            parcel.setAssignedStaffUserId(dateAssignment.getStaffUserId());
        }
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        String remark = "Rescheduled by " + adminName + " for " + nextDate
                + (normalizeBlank(payload != null ? payload.remarks() : null) != null ? " — " + payload.remarks().trim() : "");
        appendHistory(parcel.getParcelNo(), ParcelStatus.BOOKED, remark, parcel.getArea(), actor);
        auditService.record("PARCEL_RESCHEDULED", "PARCEL", parcel.getParcelNo(), remark,
                prevStatus.name(), "BOOKED (scheduled=" + nextDate + ")");

        if (parcel.getAssignedStaffUserId() != null) {
            notificationService.notifyUser(parcel.getAssignedStaffUserId(), parcel.getParcelNo(),
                    "Parcel Rescheduled", parcel.getParcelNo() + " rescheduled to " + nextDate + ".", "ASSIGNMENT");
        }

        return buildItem(parcel);
    }

    @Transactional
    public FailedReturnParcelItem updateReturnProgress(String parcelNoOrTracking, ReturnProgressPayload payload) {
        String rawNext = normalizeBlank(payload != null ? payload.status() : null);
        if (rawNext == null) {
            throw new BadRequestException("Next return status (RETURN_IN_TRANSIT or RETURNED_TO_SENDER) is required.");
        }
        ParcelStatus nextStatus;
        try {
            nextStatus = ParcelStatus.valueOf(rawNext.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid return progress status '" + rawNext + "'.");
        }
        if (nextStatus != ParcelStatus.RETURN_IN_TRANSIT && nextStatus != ParcelStatus.RETURNED_TO_SENDER) {
            throw new BadRequestException("Staff can only update approved returns to RETURN_IN_TRANSIT or RETURNED_TO_SENDER.");
        }

        Parcel parcel = findParcelOrThrow(parcelNoOrTracking);
        AuthUserResponse actor = AuthContextHolder.get();
        enforceStaffParcelAccess(parcel, actor);

        ParcelStatus cur = parcel.getStatus();
        if (cur == nextStatus) {
            throw new BadRequestException("Parcel " + parcel.getParcelNo() + " is already " + cur + ".");
        }
        boolean valid = (cur == ParcelStatus.RETURN_APPROVED && nextStatus == ParcelStatus.RETURN_IN_TRANSIT)
                || (cur == ParcelStatus.RETURN_IN_TRANSIT && nextStatus == ParcelStatus.RETURNED_TO_SENDER);
        if (!valid) {
            throw new BadRequestException("Invalid return step from " + cur + " to " + nextStatus
                    + ". Admin approval is required before return transit.");
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        String staffName = actor != null ? actor.fullName() : resolveStaffName(parcel);
        String notes = normalizeBlank(payload.notes());

        ParcelReturnRequest latest = returnRepository
                .findFirstByParcelNoOrderByCreatedAtDescIdDesc(parcel.getParcelNo())
                .orElse(null);
        if (latest != null) {
            latest.setStatus(nextStatus.name());
            latest.setUpdatedByName(staffName);
            if (nextStatus == ParcelStatus.RETURN_IN_TRANSIT) {
                latest.setInTransitAt(now);
            } else {
                latest.setReturnedToSenderAt(now);
            }
            returnRepository.save(latest);
        }

        parcel.setStatus(nextStatus);
        parcel.setUpdatedAt(now);
        parcelRepository.save(parcel);

        String remark = (nextStatus == ParcelStatus.RETURN_IN_TRANSIT ? "Return in transit with " : "Returned to sender by ")
                + staffName + (notes != null ? " — " + notes : "");
        appendHistory(parcel.getParcelNo(), nextStatus, remark, parcel.getArea(), actor);
        auditService.record(nextStatus.name(), "PARCEL", parcel.getParcelNo(), remark, cur.name(), nextStatus.name());

        notificationService.notifyRole("ADMIN", parcel.getParcelNo(),
                nextStatus == ParcelStatus.RETURN_IN_TRANSIT ? "Return In Transit" : "Returned to Sender",
                parcel.getParcelNo() + " marked " + nextStatus.name().replace('_', ' ') + " by " + staffName + ".",
                "PARCEL_UPDATE");

        return buildItem(parcel);
    }

    private FailedReturnParcelItem buildItem(Parcel parcel) {
        return new FailedReturnParcelItem(
                ParcelResponse.from(parcel),
                returnRepository.findByParcelNoOrderByCreatedAtDescIdDesc(parcel.getParcelNo())
                        .stream()
                        .map(ParcelReturnService::toDto)
                        .toList()
        );
    }

    private void enforceStaffParcelAccess(Parcel parcel, AuthUserResponse actor) {
        if (actor == null || !"STAFF".equalsIgnoreCase(actor.role())) {
            return;
        }
        String staffName = resolveStaffName(actor);
        if (!isAssignedOrRequestedByStaff(parcel, actor, staffName)) {
            throw new ForbiddenException("Access denied: parcel " + parcel.getParcelNo() + " is not assigned to you.");
        }
    }

    private boolean isAssignedOrRequestedByStaff(Parcel parcel, AuthUserResponse actor, String staffName) {
        if (actor.id() != null && actor.id().equals(parcel.getAssignedStaffUserId())) {
            return true;
        }
        if (staffName != null && parcel.getDeliveryBoy() != null && parcel.getDeliveryBoy().equalsIgnoreCase(staffName)) {
            return true;
        }
        if (actor.fullName() != null && parcel.getReturnRequestedBy() != null
                && parcel.getReturnRequestedBy().equalsIgnoreCase(actor.fullName())) {
            return true;
        }
        LocalDate sched = parcel.getScheduledDeliveryDate() != null
                ? parcel.getScheduledDeliveryDate()
                : (parcel.getBookedDate() != null ? parcel.getBookedDate().toLocalDate() : null);
        if (sched != null) {
            DailyStaffAssignment dateAssign = dailyAssignmentRepository
                    .findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(sched)
                    .orElse(null);
            if (dateAssign != null && actor.id() != null && actor.id().equals(dateAssign.getStaffUserId())) {
                return true;
            }
        }
        return false;
    }

    private String resolveStaffName(AuthUserResponse actor) {
        if (actor == null) return "Staff";
        return staffRepository.findByUserId(actor.id())
                .map(StaffProfile::getName)
                .orElse(actor.fullName());
    }

    private static String resolveStaffName(Parcel parcel) {
        return parcel.getDeliveryBoy() != null && !parcel.getDeliveryBoy().isBlank() ? parcel.getDeliveryBoy() : "Staff";
    }

    private Parcel findParcelOrThrow(String parcelNoOrTracking) {
        String clean = normalizeBlank(parcelNoOrTracking);
        if (clean == null) {
            throw new BadRequestException("Parcel ID or tracking number is required.");
        }
        String key = clean.toUpperCase(Locale.ROOT);
        return parcelRepository.findByParcelNoIgnoreCaseOrTrackingNumberIgnoreCase(key, key)
                .orElseThrow(() -> new ResourceNotFoundException("Parcel not found: " + clean));
    }

    private void appendHistory(String parcelNo, ParcelStatus status, String remarks, String location, AuthUserResponse actor) {
        ParcelStatusHistory h = new ParcelStatusHistory();
        h.setParcelNo(parcelNo);
        h.setStatus(status);
        h.setRemarks(remarks);
        h.setLocation(location);
        h.setUpdatedByUserId(actor != null ? actor.id() : null);
        h.setUpdatedByName(actor != null ? actor.fullName() : "System");
        h.setCreatedAt(LocalDateTime.now());
        historyRepository.save(h);
    }

    private static ReturnRequestHistoryDto toDto(ParcelReturnRequest r) {
        return new ReturnRequestHistoryDto(
                r.getId(),
                r.getParcelNo(),
                r.getStatus(),
                r.getReason(),
                r.getRequestedByName(),
                r.getRequestedAt(),
                r.getReviewedByName(),
                r.getReviewedAt(),
                r.getRejectionReason(),
                r.getReviewNotes(),
                r.getInTransitAt(),
                r.getReturnedToSenderAt(),
                r.getUpdatedByName()
        );
    }

    private static String normalizeBlank(String raw) {
        if (raw == null) return null;
        String t = raw.trim();
        return t.isEmpty() ? null : t;
    }
}
