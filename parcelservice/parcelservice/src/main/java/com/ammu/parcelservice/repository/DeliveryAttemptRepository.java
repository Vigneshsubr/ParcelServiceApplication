package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.DeliveryAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface DeliveryAttemptRepository extends JpaRepository<DeliveryAttempt, Long> {
    List<DeliveryAttempt> findByParcelNoOrderByDeliveryTimestampDescIdDesc(String parcelNo);
    List<DeliveryAttempt> findByDeliveryDateOrderByDeliveryTimestampDescIdDesc(LocalDate deliveryDate);
}
