package com.ammu.parcelservice.dto;

/**
 * Request payload for assigning a delivery boy to a parcel.
 */
public record AssignDeliveryRequest(
        String deliveryBoy
) {
}
