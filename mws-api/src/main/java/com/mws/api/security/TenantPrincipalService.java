package com.mws.api.security;

import com.mws.api.common.exception.AuthenticationFailedException;
import com.mws.api.common.exception.BadRequestException;
import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.Tenant;
import com.mws.api.tenant.TenantMembership;
import com.mws.api.tenant.TenantMembershipRepository;
import com.mws.api.tenant.TenantStatus;
import com.mws.api.tenant.User;
import com.mws.api.tenant.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class TenantPrincipalService {

    private static final String INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";

    private final UserRepository userRepository;
    private final TenantMembershipRepository membershipRepository;
    private final PasswordEncoder passwordEncoder;

    public TenantPrincipalService(
            UserRepository userRepository,
            TenantMembershipRepository membershipRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.membershipRepository = membershipRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public TenantUserPrincipal authenticateCredentials(String rawEmail, String rawPassword, String optionalTenantSlug) {
        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new AuthenticationFailedException(INVALID_CREDENTIALS_MESSAGE));

        if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new AuthenticationFailedException(INVALID_CREDENTIALS_MESSAGE);
        }

        if (!user.isActive()) {
            throw new AuthenticationFailedException("User account is inactive.");
        }

        TenantMembership membership = resolveActiveMembershipForLogin(user.getId(), optionalTenantSlug);
        return toPrincipal(membership, null, null);
    }

    @Transactional(readOnly = true)
    public TenantUserPrincipal loadActivePrincipal(
            UUID userId,
            UUID tenantId,
            UUID membershipId,
            UUID tokenId,
            Instant tokenExpiresAt
    ) {
        TenantMembership membership = membershipRepository
                .findDetailedByIdAndTenantIdAndUserId(membershipId, tenantId, userId)
                .orElseThrow(() -> new AuthenticationFailedException("Authenticated tenant membership is no longer valid."));

        User user = membership.getUser();
        Tenant tenant = membership.getTenant();

        if (!user.isActive()) {
            throw new AuthenticationFailedException("User account is inactive.");
        }
        if (membership.getStatus() != MembershipStatus.ACTIVE) {
            throw new AuthenticationFailedException("Tenant membership is suspended.");
        }
        if (tenant.getStatus() != TenantStatus.ACTIVE) {
            throw new AuthenticationFailedException("Tenant organization is suspended.");
        }

        return toPrincipal(membership, tokenId, tokenExpiresAt);
    }

    private TenantMembership resolveActiveMembershipForLogin(UUID userId, String optionalTenantSlug) {
        if (optionalTenantSlug != null && !optionalTenantSlug.isBlank()) {
            TenantMembership membership = membershipRepository
                    .findDetailedByUserIdAndTenantSlug(userId, optionalTenantSlug.trim().toLowerCase(Locale.ROOT))
                    .orElseThrow(() -> new AuthenticationFailedException(INVALID_CREDENTIALS_MESSAGE));
            if (membership.getStatus() != MembershipStatus.ACTIVE) {
                throw new AuthenticationFailedException("Tenant membership is suspended.");
            }
            if (membership.getTenant().getStatus() != TenantStatus.ACTIVE) {
                throw new AuthenticationFailedException("Tenant organization is suspended.");
            }
            return membership;
        }

        List<TenantMembership> activeMemberships = membershipRepository.findAllActiveDetailedByUserId(userId);
        if (activeMemberships.isEmpty()) {
            throw new AuthenticationFailedException("No active tenant membership exists for this account.");
        }
        if (activeMemberships.size() > 1) {
            throw new BadRequestException("Multiple active tenant memberships found; please specify tenantSlug.");
        }
        return activeMemberships.getFirst();
    }

    private TenantUserPrincipal toPrincipal(TenantMembership membership, UUID tokenId, Instant tokenExpiresAt) {
        User user = membership.getUser();
        Tenant tenant = membership.getTenant();
        return new TenantUserPrincipal(
                user.getId(),
                tenant.getId(),
                membership.getId(),
                membership.getRole().getCode(),
                user.isActive(),
                membership.getStatus(),
                tenant.getStatus(),
                user.getEmail(),
                user.getFullName(),
                tenant.getSlug(),
                tenant.getName(),
                tokenId,
                tokenExpiresAt
        );
    }
}
