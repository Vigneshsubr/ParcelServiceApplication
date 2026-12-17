package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.ParcelStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParcelStatusHistoryRepository extends JpaRepository<ParcelStatusHistory, Long> {
    List<ParcelStatusHistory> findByParcelNoOrderByCreatedAtAscIdAsc(String parcelNo);
    boolean existsByParcelNo(String parcelNo);
}
