package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.PaymentRefund;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRefundRepository extends JpaRepository<PaymentRefund, Long> {
    List<PaymentRefund> findByPaymentIdOrderByCreatedAtDescIdDesc(Long paymentId);
    List<PaymentRefund> findAllByOrderByCreatedAtDescIdDesc();
}
