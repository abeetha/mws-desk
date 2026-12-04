package com.mws.api.security;

import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantStatus;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public final class TenantUserPrincipal implements UserDetails {

    private final UUID userId;
    private final UUID tenantId;
    private final UUID tenantMembershipId;
    private final RoleCode role;
    private final boolean userActive;
    private final MembershipStatus membershipStatus;
    private final TenantStatus tenantStatus;
    private final String email;
    private final String fullName;
    private final String tenantSlug;
    private final String tenantName;
    private final UUID tokenId;
    private final Instant tokenExpiresAt;
    private final Collection<? extends GrantedAuthority> authorities;

    public TenantUserPrincipal(
            UUID userId,
            UUID tenantId,
            UUID tenantMembershipId,
            RoleCode role,
            boolean userActive,
            MembershipStatus membershipStatus,
            TenantStatus tenantStatus,
            String email,
            String fullName,
            String tenantSlug,
            String tenantName,
            UUID tokenId,
            Instant tokenExpiresAt
    ) {
        this.userId = Objects.requireNonNull(userId, "userId must not be null");
        this.tenantId = Objects.requireNonNull(tenantId, "tenantId must not be null");
        this.tenantMembershipId = Objects.requireNonNull(tenantMembershipId, "tenantMembershipId must not be null");
        this.role = Objects.requireNonNull(role, "role must not be null");
        this.userActive = userActive;
        this.membershipStatus = Objects.requireNonNull(membershipStatus, "membershipStatus must not be null");
        this.tenantStatus = Objects.requireNonNull(tenantStatus, "tenantStatus must not be null");
        this.email = Objects.requireNonNull(email, "email must not be null");
        this.fullName = Objects.requireNonNull(fullName, "fullName must not be null");
        this.tenantSlug = Objects.requireNonNull(tenantSlug, "tenantSlug must not be null");
        this.tenantName = Objects.requireNonNull(tenantName, "tenantName must not be null");
        this.tokenId = tokenId;
        this.tokenExpiresAt = tokenExpiresAt;
        this.authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public UUID getTenantMembershipId() {
        return tenantMembershipId;
    }

    public RoleCode getRole() {
        return role;
    }

    public boolean isUserActive() {
        return userActive;
    }

    public String getUserStatus() {
        return userActive ? "ACTIVE" : "INACTIVE";
    }

    public MembershipStatus getMembershipStatus() {
        return membershipStatus;
    }

    public TenantStatus getTenantStatus() {
        return tenantStatus;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public String getTenantSlug() {
        return tenantSlug;
    }

    public String getTenantName() {
        return tenantName;
    }

    public UUID getTokenId() {
        return tokenId;
    }

    public Instant getTokenExpiresAt() {
        return tokenExpiresAt;
    }

    public boolean isTenantAdmin() {
        return role == RoleCode.TENANT_ADMIN;
    }

    public boolean isAgent() {
        return role == RoleCode.AGENT;
    }

    public boolean isRequester() {
        return role == RoleCode.REQUESTER;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return null;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return membershipStatus == MembershipStatus.ACTIVE && tenantStatus == TenantStatus.ACTIVE;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return userActive && membershipStatus == MembershipStatus.ACTIVE && tenantStatus == TenantStatus.ACTIVE;
    }
}
