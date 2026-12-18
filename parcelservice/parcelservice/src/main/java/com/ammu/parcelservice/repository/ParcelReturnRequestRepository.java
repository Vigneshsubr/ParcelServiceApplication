package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.ParcelReturnRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ParcelReturnRequestRepository extends JpaRepository<ParcelReturnRequest, Long> {
    List<ParcelReturnRequest> findByParcelNoOrderByCreatedAtDescIdDesc(String parcelNo);
    Optional<ParcelReturnRequest> findFirstByParcelNoOrderByCreatedAtDescIdDesc(String parcelNo);
    List<ParcelReturnRequest> findAllByOrderByCreatedAtDescIdDesc();
}
