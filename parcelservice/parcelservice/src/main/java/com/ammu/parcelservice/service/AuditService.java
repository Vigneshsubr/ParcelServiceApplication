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
        AuthUserResponse actor = AuthContextHolder.get();
        AuditLog log = new AuditLog();
        log.setActorUserId(actor != null ? actor.id() : null);
        log.setActorName(actor != null ? actor.fullName() : "System");
        log.setActorRole(actor != null ? actor.role() : "SYSTEM");
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(details != null && details.length() > 395 ? details.substring(0, 395) : details);
        log.setCreatedAt(LocalDateTime.now());
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> listRecent() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDescIdDesc();
    }
}
