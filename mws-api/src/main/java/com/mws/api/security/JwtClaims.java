package com.mws.api.security;

import com.mws.api.tenant.RoleCode;

import java.time.Instant;
import java.util.UUID;

public record JwtClaims(
        UUID tokenId,
        UUID userId,
        UUID tenantId,
        UUID tenantMembershipId,
        RoleCode role,
        Instant issuedAt,
        Instant expiresAt
) {
}
