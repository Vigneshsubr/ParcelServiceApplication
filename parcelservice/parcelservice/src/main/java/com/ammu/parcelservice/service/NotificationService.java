package com.ammu.parcelservice.service;

import com.ammu.parcelservice.config.AuthContextHolder;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.entity.AppNotification;
import com.ammu.parcelservice.exception.ForbiddenException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.AppNotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Creates and queries user- and role-scoped operational notifications.
 */
@Service
public class NotificationService {

    private final AppNotificationRepository notificationRepository;

    public NotificationService(AppNotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void notifyUser(Long userId, String parcelNo, String title, String message, String type) {
        if (userId == null) {
            return;
        }
        AppNotification n = new AppNotification();
        n.setRecipientUserId(userId);
        n.setParcelNo(parcelNo);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type != null ? type : "INFO");
        n.setReadFlag(false);
        n.setCreatedAt(LocalDateTime.now());
        notificationRepository.save(n);
    }

    @Transactional
    public void notifyRole(String role, String parcelNo, String title, String message, String type) {
        if (role == null || role.isBlank()) {
            return;
        }
        AppNotification n = new AppNotification();
        n.setRecipientRole(role.toUpperCase());
        n.setParcelNo(parcelNo);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type != null ? type : "INFO");
        n.setReadFlag(false);
        n.setCreatedAt(LocalDateTime.now());
        notificationRepository.save(n);
    }

    @Transactional(readOnly = true)
    public List<AppNotification> listMyNotifications() {
        AuthUserResponse user = AuthContextHolder.get();
        if (user == null) {
            return List.of();
        }
        return notificationRepository.findForUserOrRole(user.id(), user.role());
    }

    @Transactional
    public AppNotification markRead(Long id) {
        AuthUserResponse user = AuthContextHolder.get();
        AppNotification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        if (user != null) {
            boolean ownsByUser = user.id() != null && user.id().equals(n.getRecipientUserId());
            boolean ownsByRole = n.getRecipientUserId() == null && n.getRecipientRole() != null
                    && n.getRecipientRole().equalsIgnoreCase(user.role());
            if (!ownsByUser && !ownsByRole && !AuthContextHolder.isAdmin()) {
                throw new ForbiddenException("Cannot modify another user's notification.");
            }
        }
        n.setReadFlag(true);
        return notificationRepository.save(n);
    }

    @Transactional
    public void markAllRead() {
        List<AppNotification> mine = listMyNotifications();
        for (AppNotification n : mine) {
            if (!n.isReadFlag()) {
                n.setReadFlag(true);
                notificationRepository.save(n);
            }
        }
    }
}
