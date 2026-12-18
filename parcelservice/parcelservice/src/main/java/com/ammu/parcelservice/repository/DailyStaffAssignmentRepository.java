package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.DailyStaffAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DailyStaffAssignmentRepository extends JpaRepository<DailyStaffAssignment, Long> {
    Optional<DailyStaffAssignment> findFirstByAssignmentDateAndActiveTrueOrderByCreatedAtDescIdDesc(LocalDate assignmentDate);
    List<DailyStaffAssignment> findByAssignmentDateOrderByCreatedAtDescIdDesc(LocalDate assignmentDate);
    List<DailyStaffAssignment> findAllByOrderByAssignmentDateDescCreatedAtDescIdDesc();
}
