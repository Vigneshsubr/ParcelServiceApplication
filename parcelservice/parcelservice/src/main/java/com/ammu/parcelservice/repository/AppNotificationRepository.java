package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.AppNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {
    @Query("""
            SELECT n FROM AppNotification n
            WHERE n.recipientUserId = :userId
               OR (:role IS NOT NULL AND n.recipientRole = :role AND n.recipientUserId IS NULL)
            ORDER BY n.createdAt DESC, n.id DESC
            """)
    List<AppNotification> findForUserOrRole(@Param("userId") Long userId, @Param("role") String role);
}
