package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.DeliveryArea;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeliveryAreaRepository extends JpaRepository<DeliveryArea, Long> {
    Optional<DeliveryArea> findByNameIgnoreCase(String name);
    Optional<DeliveryArea> findByCodeIgnoreCase(String code);
    List<DeliveryArea> findAllByOrderByNameAsc();
    List<DeliveryArea> findByActiveTrueOrderByNameAsc();
}
