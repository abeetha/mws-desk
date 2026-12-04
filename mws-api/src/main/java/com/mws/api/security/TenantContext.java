package com.mws.api.security;

import com.mws.api.common.exception.TenantContextMissingException;

import java.util.Optional;
import java.util.UUID;

/**
 * Thread-bound authoritative tenant context populated exclusively after verified authentication.
 * Must always be cleared in a finally block at request completion or async task completion.
 */
public final class TenantContext {

    private static final ThreadLocal<TenantUserPrincipal> CURRENT = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void set(TenantUserPrincipal principal) {
        if (principal == null || !principal.isEnabled()) {
            clear();
            throw new TenantContextMissingException("Cannot establish tenant context for unauthenticated or inactive principal.");
        }
        CURRENT.set(principal);
    }

    public static Optional<TenantUserPrincipal> getCurrentPrincipal() {
        return Optional.ofNullable(CURRENT.get());
    }

    public static Optional<UUID> getCurrentTenantId() {
        return getCurrentPrincipal().map(TenantUserPrincipal::getTenantId);
    }

    public static TenantUserPrincipal requirePrincipal() {
        TenantUserPrincipal principal = CURRENT.get();
        if (principal == null || !principal.isEnabled()) {
            throw new TenantContextMissingException("Authenticated tenant context is required.");
        }
        return principal;
    }

    public static UUID requireTenantId() {
        return requirePrincipal().getTenantId();
    }

    public static UUID requireUserId() {
        return requirePrincipal().getUserId();
    }

    public static void clear() {
        CURRENT.remove();
    }
}
