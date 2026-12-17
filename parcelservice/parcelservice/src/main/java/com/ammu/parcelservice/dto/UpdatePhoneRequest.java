package com.ammu.parcelservice.dto;

/**
 * Request payload for updating a parcel's sender WhatsApp mobile number.
 */
public record UpdatePhoneRequest(
        String senderPhone
) {
}
