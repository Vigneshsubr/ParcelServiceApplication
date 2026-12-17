package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.StaffProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StaffProfileRepository extends JpaRepository<StaffProfile, Long> {
    Optional<StaffProfile> findByUserId(Long userId);
    Optional<StaffProfile> findByNameIgnoreCase(String name);
    List<StaffProfile> findAllByOrderByNameAsc();
    List<StaffProfile> findByActiveTrueOrderByNameAsc();
}
