package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.DriverHandover;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DriverHandoverRepository extends JpaRepository<DriverHandover, Long> {
    List<DriverHandover> findByHandoverDateOrderByHandoverTimestampDescIdDesc(LocalDate handoverDate);
    List<DriverHandover> findAllByOrderByHandoverDateDescHandoverTimestampDesc();
    Optional<DriverHandover> findByIdempotencyKey(String idempotencyKey);
}
