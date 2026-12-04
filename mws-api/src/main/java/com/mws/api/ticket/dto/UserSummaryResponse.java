package com.mws.api.ticket.dto;

import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantMembership;

import java.util.UUID;

public record UserSummaryResponse(
        UUID id,
        String email,
        String fullName,
        RoleCode role
) {
    public static UserSummaryResponse from(TenantMembership membership) {
        return new UserSummaryResponse(
                membership.getUser().getId(),
                membership.getUser().getEmail(),
                membership.getUser().getFullName(),
                membership.getRole().getCode()
        );
    }
}
