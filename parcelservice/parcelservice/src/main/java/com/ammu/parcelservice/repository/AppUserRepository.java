package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Repository for {@link AppUser}.
 */
public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByUsernameIgnoreCase(String username);

    Optional<AppUser> findByPhone(String phone);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    Optional<AppUser> findByResetToken(String resetToken);

    @Query("""
            SELECT u FROM AppUser u
            WHERE LOWER(u.username) = LOWER(:identifier)
               OR LOWER(COALESCE(u.email, '')) = LOWER(:identifier)
               OR u.phone = :identifier
            """)
    Optional<AppUser> findByLoginIdentifier(@Param("identifier") String identifier);

    List<AppUser> findByRoleIgnoreCaseOrderByFullNameAsc(String role);
}
