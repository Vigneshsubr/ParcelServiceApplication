package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.entity.AuditLog;
import com.ammu.parcelservice.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Records immutable operational and administrative audit trail events.
 */
@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(String action, String entityType, String entityId, String details) {
        record(action, entityType, entityId, details, null, null);
    }

    @Transactional
    public void record(String action, String entityType, String entityId, String details, String previousValue, String newValue) {
        AuthUserResponse actor = AuthContextHolder.get();
        AuditLog log = new AuditLog();
        log.setActorUserId(actor != null ? actor.id() : null);
        log.setActorName(actor != null ? actor.fullName() : "System");
        log.setActorRole(actor != null ? actor.role() : "SYSTEM");
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(truncate(details, 395));
        log.setPreviousValue(truncate(previousValue, 495));
        log.setNewValue(truncate(newValue, 495));
        log.setCreatedAt(LocalDateTime.now());
        auditLogRepository.save(log);
    }

    private static String truncate(String val, int max) {
        if (val == null) return null;
        return val.length() > max ? val.substring(0, max) : val;
    }

    @Transactional(readOnly = true)
    public List<AuditLog> listRecent() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDescIdDesc();
    }
}
