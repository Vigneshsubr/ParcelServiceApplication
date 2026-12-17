package com.ammu.parcelservice.dto;

/**
 * DTOs for authentication, customer signup, password reset, and user profiles.
 */
public final class AuthDto {

    private AuthDto() {
    }

    public record LoginRequest(
            String username,
            String password,
            String role
    ) {
    }

    public record SignupRequest(
            String fullName,
            String phone,
            String email,
            String address,
            String area,
            String password,
            String username
    ) {
    }

    public record ForgotPasswordRequest(
            String identifier
    ) {
    }

    public record ForgotPasswordResponse(
            String message,
            String identifier,
            String resetToken
    ) {
    }

    public record ResetPasswordRequest(
            String identifier,
            String resetToken,
            String newPassword
    ) {
    }

    public record ChangePasswordRequest(
            String currentPassword,
            String newPassword
    ) {
    }

    public record UpdateProfileRequest(
            String fullName,
            String phone,
            String email,
            String address,
            String vehicleNo
    ) {
    }

    public record AuthUserResponse(
            String token,
            String username,
            String fullName,
            String role,
            Long id,
            String phone,
            String email,
            String address,
            Long customerId,
            Long staffId,
            String vehicleNo
    ) {
    }
}
