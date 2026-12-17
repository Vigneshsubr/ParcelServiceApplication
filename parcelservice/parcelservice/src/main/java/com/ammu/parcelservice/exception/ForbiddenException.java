package com.ammu.parcelservice.exception;

/**
 * Thrown when an authenticated user lacks permission for a role-restricted operation (HTTP 403).
 */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
