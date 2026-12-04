package com.mws.api.tenant.dto;

import com.mws.api.tenant.MembershipStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateMembershipStatusRequest(
        @NotNull(message = "Membership status is required.")
        MembershipStatus status
) {
}
