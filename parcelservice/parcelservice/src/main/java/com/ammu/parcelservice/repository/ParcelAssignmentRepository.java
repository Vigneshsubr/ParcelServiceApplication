package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.ParcelAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParcelAssignmentRepository extends JpaRepository<ParcelAssignment, Long> {
    List<ParcelAssignment> findByParcelNoOrderByAssignedAtDescIdDesc(String parcelNo);
}
