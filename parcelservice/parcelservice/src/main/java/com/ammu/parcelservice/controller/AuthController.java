package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.dto.AuthDto.ChangePasswordRequest;
import com.ammu.parcelservice.dto.AuthDto.ForgotPasswordRequest;
import com.ammu.parcelservice.dto.AuthDto.ForgotPasswordResponse;
import com.ammu.parcelservice.dto.AuthDto.LoginRequest;
import com.ammu.parcelservice.dto.AuthDto.ResetPasswordRequest;
import com.ammu.parcelservice.dto.AuthDto.SignupRequest;
import com.ammu.parcelservice.dto.AuthDto.UpdateProfileRequest;
import com.ammu.parcelservice.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * REST endpoints for login, customer registration, password management, and profile updates.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthUserResponse login(@RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthUserResponse> signup(@RequestBody SignupRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signup(req));
    }

    @PostMapping("/forgot-password")
    public ForgotPasswordResponse forgotPassword(@RequestBody ForgotPasswordRequest req) {
        return authService.forgotPassword(req);
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return Map.of("message", "Password updated successfully. You can now sign in.");
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(@RequestBody ChangePasswordRequest req) {
        authService.changePassword(req);
        return Map.of("message", "Password changed successfully.");
    }

    @GetMapping("/me")
    public AuthUserResponse me(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return authService.validateToken(extractBearerToken(authorization));
    }

    @PutMapping("/profile")
    public AuthUserResponse updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody UpdateProfileRequest req
    ) {
        return authService.updateProfile(req, extractBearerToken(authorization));
    }

    @PostMapping("/logout")
    public Map<String, String> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        authService.logout(extractBearerToken(authorization));
        return Map.of("message", "Logged out");
    }

    public static String extractBearerToken(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            return null;
        }
        return header.substring(7).trim();
    }
}
