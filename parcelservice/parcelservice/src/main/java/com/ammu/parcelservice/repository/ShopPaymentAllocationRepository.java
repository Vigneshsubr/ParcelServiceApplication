package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.ShopPaymentAllocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShopPaymentAllocationRepository extends JpaRepository<ShopPaymentAllocation, Long> {
    List<ShopPaymentAllocation> findByShopPaymentId(Long shopPaymentId);
    List<ShopPaymentAllocation> findByParcelNo(String parcelNo);
}
