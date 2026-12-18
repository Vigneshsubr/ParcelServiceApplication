package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.ShopPayment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShopPaymentRepository extends JpaRepository<ShopPayment, Long> {
    List<ShopPayment> findByShopIdOrderByPaidAtDescIdDesc(Long shopId);
    List<ShopPayment> findAllByOrderByPaidAtDescIdDesc();
    Optional<ShopPayment> findByIdempotencyKey(String idempotencyKey);
}
