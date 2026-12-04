package com.mws.api.security.dto;

import com.mws.api.security.TenantUserPrincipal;
import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantStatus;

import java.util.UUID;

public record AuthenticatedUserResponse(
        UUID userId,
        String email,
        String fullName,
        String userStatus,
        UUID tenantId,
        String tenantSlug,
        String tenantName,
        TenantStatus tenantStatus,
        UUID tenantMembershipId,
        MembershipStatus membershipStatus,
        RoleCode role
) {
    public static AuthenticatedUserResponse from(TenantUserPrincipal principal) {
        return new AuthenticatedUserResponse(
                principal.getUserId(),
                principal.getEmail(),
                principal.getFullName(),
                principal.getUserStatus(),
                principal.getTenantId(),
                principal.getTenantSlug(),
                principal.getTenantName(),
                principal.getTenantStatus(),
                principal.getTenantMembershipId(),
                principal.getMembershipStatus(),
                principal.getRole()
        );
    }
}
