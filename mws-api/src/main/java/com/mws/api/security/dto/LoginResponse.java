package com.mws.api.security.dto;

import java.time.Instant;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        Instant expiresAt,
        AuthenticatedUserResponse user
) {
}
