package com.ammu.parcelservice.exception;

/**
 * Exception thrown when a requested parcel or resource does not exist.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
