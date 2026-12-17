package com.ammu.parcelservice.dto;

import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentMode;

import java.math.BigDecimal;

/**
 * Request payload for transitioning a parcel's delivery status.
 */
public record UpdateStatusRequest(
        ParcelStatus status,
        PaymentMode paymentMode,
        String remarks,
        String location,
        BigDecimal collectedAmount
) {
}
