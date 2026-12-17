package com.ammu.parcelservice.config;

import com.ammu.parcelservice.controller.AuthController;
import com.ammu.parcelservice.dto.AuthDto.AuthUserResponse;
import com.ammu.parcelservice.exception.ForbiddenException;
import com.ammu.parcelservice.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Arrays;

/**
 * Protects /api/** endpoints with signed bearer token validation and role authorization.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String ATTR_AUTH_USER = "AMMU_AUTH_USER";

    private final AuthService authService;

    public AuthInterceptor(AuthService authService) {
        this.authService = authService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String token = AuthController.extractBearerToken(request.getHeader("Authorization"));
        AuthUserResponse user = authService.validateToken(token);
        AuthContextHolder.set(user);
        request.setAttribute(ATTR_AUTH_USER, user);

        if (handler instanceof HandlerMethod hm) {
            RequireRole reqRole = hm.getMethodAnnotation(RequireRole.class);
            if (reqRole == null) {
                reqRole = hm.getBeanType().getAnnotation(RequireRole.class);
            }
            if (reqRole != null && reqRole.value().length > 0) {
                boolean allowed = Arrays.stream(reqRole.value())
                        .anyMatch(r -> r.equalsIgnoreCase(user.role()));
                if (!allowed) {
                    throw new ForbiddenException("Access denied for role '" + user.role() + "'. Required: " + String.join(", ", reqRole.value()));
                }
            }
        }
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        AuthContextHolder.clear();
    }
}
