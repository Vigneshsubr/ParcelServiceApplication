package com.ammu.parcelservice.exception;

/**
 * Exception thrown when authentication is missing or credentials are invalid.
 */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}
