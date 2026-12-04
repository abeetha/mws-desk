package com.mws.api.security;

import org.springframework.core.task.TaskDecorator;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Propagates both Spring SecurityContext and TenantContext to asynchronous worker threads
 * and unconditionally clears both when the async task finishes to prevent cross-tenant leakage
 * across pooled threads.
 */
public class TenantContextTaskDecorator implements TaskDecorator {

    @Override
    public Runnable decorate(Runnable runnable) {
        TenantUserPrincipal capturedPrincipal = TenantContext.getCurrentPrincipal().orElse(null);
        SecurityContext capturedSecurityContext = SecurityContextHolder.getContext();

        return () -> {
            TenantUserPrincipal previousPrincipal = TenantContext.getCurrentPrincipal().orElse(null);
            SecurityContext previousSecurityContext = SecurityContextHolder.getContext();
            try {
                if (capturedSecurityContext != null && capturedSecurityContext.getAuthentication() != null) {
                    SecurityContext copy = SecurityContextHolder.createEmptyContext();
                    copy.setAuthentication(capturedSecurityContext.getAuthentication());
                    SecurityContextHolder.setContext(copy);
                } else {
                    SecurityContextHolder.clearContext();
                }

                if (capturedPrincipal != null && capturedPrincipal.isEnabled()) {
                    TenantContext.set(capturedPrincipal);
                } else {
                    TenantContext.clear();
                }

                runnable.run();
            } finally {
                if (previousPrincipal != null && previousPrincipal.isEnabled()) {
                    TenantContext.set(previousPrincipal);
                } else {
                    TenantContext.clear();
                }
                if (previousSecurityContext != null && previousSecurityContext.getAuthentication() != null) {
                    SecurityContextHolder.setContext(previousSecurityContext);
                } else {
                    SecurityContextHolder.clearContext();
                }
            }
        };
    }
}
