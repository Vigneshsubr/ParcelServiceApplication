package com.ammu.parcelservice.entity;

/**
 * Lifecycle status of a parcel.
 */
public enum ParcelStatus {
    BOOKED,
    PICKED_UP,
    IN_TRANSIT,
    OUT,
    DELIVERED,
    FAILED,
    RETURN_REQUESTED,
    RETURN_APPROVED,
    RETURN_REJECTED,
    RETURN_IN_TRANSIT,
    RETURNED_TO_SENDER,
    RETURNED,
    CANCELLED
}
