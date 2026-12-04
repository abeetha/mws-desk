package com.mws.api.security.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Email must be a valid email address.")
        @Size(max = 255, message = "Email must not exceed 255 characters.")
        String email,

        @NotBlank(message = "Password is required.")
        @Size(max = 255, message = "Password must not exceed 255 characters.")
        String password,

        @Size(max = 64, message = "Tenant slug must not exceed 64 characters.")
        String tenantSlug
) {
}
