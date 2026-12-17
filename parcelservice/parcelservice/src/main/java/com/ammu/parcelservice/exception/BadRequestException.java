package com.ammu.parcelservice.exception;

/**
 * Exception thrown when request input or state transition is invalid.
 */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
