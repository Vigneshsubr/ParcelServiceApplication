package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.PaymentMode;
import com.ammu.parcelservice.entity.PaymentType;

import java.math.BigDecimal;

/**
 * Request payload for creating a new parcel booking.
 */
public record CreateParcelRequest(
        String shopName,
        String deliveryShop,
        String broughtBy,
        String senderPhone,
        String receiverAddr,
        String area,
        Integer boxCount,
        BigDecimal amount,
        PaymentType paymentType,
        PaymentMode paymentMode,
        Long customerId,
        Long areaId
) {
}
