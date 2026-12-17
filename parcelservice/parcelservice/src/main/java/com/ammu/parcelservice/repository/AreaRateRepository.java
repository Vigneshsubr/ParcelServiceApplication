package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.AreaRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AreaRateRepository extends JpaRepository<AreaRate, Long> {
    Optional<AreaRate> findFirstByAreaIdAndActiveTrueOrderByEffectiveFromDescIdDesc(Long areaId);
    Optional<AreaRate> findFirstByAreaNameIgnoreCaseAndActiveTrueOrderByEffectiveFromDescIdDesc(String areaName);
    List<AreaRate> findAllByOrderByAreaNameAscIdDesc();
    List<AreaRate> findByAreaIdOrderByEffectiveFromDescIdDesc(Long areaId);
}
