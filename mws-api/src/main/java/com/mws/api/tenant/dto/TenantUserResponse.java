package com.mws.api.tenant.dto;

import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantMembership;

import java.time.Instant;
import java.util.UUID;

public record TenantUserResponse(
        UUID userId,
        UUID tenantMembershipId,
        UUID tenantId,
        String email,
        String fullName,
        boolean userActive,
        RoleCode role,
        MembershipStatus membershipStatus,
        Instant createdAt
) {
    public static TenantUserResponse from(TenantMembership membership) {
        return new TenantUserResponse(
                membership.getUser().getId(),
                membership.getId(),
                membership.getTenant().getId(),
                membership.getUser().getEmail(),
                membership.getUser().getFullName(),
                membership.getUser().isActive(),
                membership.getRole().getCode(),
                membership.getStatus(),
                membership.getCreatedAt()
        );
    }
}
