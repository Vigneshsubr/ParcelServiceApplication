package com.ammu.parcelservice.config;

import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;

/**
 * Request-scoped holder storing the verified authenticated user for service-layer authorization.
 */
public final class AuthContextHolder {

    private static final ThreadLocal<AuthUserResponse> CURRENT = new ThreadLocal<>();

    private AuthContextHolder() {
    }

    public static void set(AuthUserResponse user) {
        CURRENT.set(user);
    }

    public static AuthUserResponse get() {
        return CURRENT.get();
    }

    public static void clear() {
        CURRENT.remove();
    }

    public static boolean isAdmin() {
        AuthUserResponse user = CURRENT.get();
        return user != null && "ADMIN".equalsIgnoreCase(user.role());
    }

    public static boolean isStaff() {
        AuthUserResponse user = CURRENT.get();
        return user != null && "STAFF".equalsIgnoreCase(user.role());
    }

    public static boolean isCustomer() {
        AuthUserResponse user = CURRENT.get();
        return user != null && "CUSTOMER".equalsIgnoreCase(user.role());
    }
}
