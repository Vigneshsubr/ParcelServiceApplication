package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.ReceiptRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ReceiptRecordRepository extends JpaRepository<ReceiptRecord, Long> {
    Optional<ReceiptRecord> findByParcelNo(String parcelNo);
    Optional<ReceiptRecord> findByReceiptNumber(String receiptNumber);
}
