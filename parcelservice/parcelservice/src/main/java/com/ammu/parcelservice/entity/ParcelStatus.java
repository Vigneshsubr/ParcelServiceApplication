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
    RETURNED,
    CANCELLED
}
