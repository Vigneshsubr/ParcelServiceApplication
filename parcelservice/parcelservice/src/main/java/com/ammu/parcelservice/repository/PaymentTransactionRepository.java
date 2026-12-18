package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    List<PaymentTransaction> findByParcelNoOrderByCollectedAtDescIdDesc(String parcelNo);
    List<PaymentTransaction> findAllByOrderByCollectedAtDescIdDesc();
    boolean existsByPaymentRef(String paymentRef);
    Optional<PaymentTransaction> findByIdempotencyKey(String idempotencyKey);
}
