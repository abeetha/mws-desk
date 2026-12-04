package com.mws.api.security;

import com.mws.api.common.exception.InvalidJwtException;
import com.mws.api.common.exception.TenantContextMissingException;
import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TenantContextAndSecurityUnitTest {

    @AfterEach
    void tearDown() {
        TenantContext.clear();
        SecurityContextHolder.clearContext();
    }

    @Test
    void unauthenticatedThreadCannotAcquireTenantContext() {
        TenantContext.clear();
        assertThat(TenantContext.getCurrentTenantId()).isEmpty();
        assertThatThrownBy(TenantContext::requireTenantId)
                .isInstanceOf(TenantContextMissingException.class);
    }

    @Test
    void taskDecoratorPropagatesContextAndClearsPooledThreadAfterExecution() throws Exception {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(1);
        executor.setTaskDecorator(new TenantContextTaskDecorator());
        executor.initialize();

        try {
            TenantUserPrincipal principal = samplePrincipal(RoleCode.TENANT_ADMIN);
            TenantContext.set(principal);
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities())
            );

            CompletableFuture<UUID> propagatedTenantFuture = CompletableFuture.supplyAsync(
                    TenantContext::requireTenantId,
                    executor
            );
            assertThat(propagatedTenantFuture.get(5, TimeUnit.SECONDS)).isEqualTo(principal.getTenantId());

            // Clear caller thread and submit a second task to the SAME single-thread pool worker
            TenantContext.clear();
            SecurityContextHolder.clearContext();

            CompletableFuture<Boolean> leakedFuture = CompletableFuture.supplyAsync(
                    () -> TenantContext.getCurrentTenantId().isPresent()
                            || SecurityContextHolder.getContext().getAuthentication() != null,
                    executor
            );
            assertThat(leakedFuture.get(5, TimeUnit.SECONDS)).isFalse();
        } finally {
            executor.shutdown();
        }
    }

    @Test
    void jwtPropertiesRejectsMissingShortOrInsecureProdSecrets() {
        MockEnvironment prodEnv = new MockEnvironment().withProperty("spring.profiles.active", "prod");
        prodEnv.setActiveProfiles("prod");

        JwtProperties blankProps = new JwtProperties(prodEnv);
        blankProps.setSecret("   ");
        assertThatThrownBy(blankProps::validate).isInstanceOf(IllegalStateException.class);

        JwtProperties shortProps = new JwtProperties(prodEnv);
        shortProps.setSecret("too-short-secret");
        assertThatThrownBy(shortProps::validate).isInstanceOf(IllegalStateException.class);

        JwtProperties devPlaceholderInProd = new JwtProperties(prodEnv);
        devPlaceholderInProd.setSecret("mws-local-dev-signing-secret-change-before-prod-2026!");
        assertThatThrownBy(devPlaceholderInProd::validate).isInstanceOf(IllegalStateException.class);

        JwtProperties strongProdProps = new JwtProperties(prodEnv);
        strongProdProps.setSecret("9f8e7d6c5b4a392817263544536271809f8e7d6c5b4a3928");
        strongProdProps.validate();
    }

    @Test
    void jwtTokenServiceValidatesSignaturesAndRejectsTamperedOrExpiredTokens() {
        MockEnvironment testEnv = new MockEnvironment();
        JwtProperties props = new JwtProperties(testEnv);
        props.setSecret("unit-test-strong-hmac-sha256-secret-key-2026-32bytes+");
        props.setIssuer("mws-unit-test");
        props.setExpirationMinutes(15);
        props.validate();

        JwtTokenService tokenService = new JwtTokenService(props);
        TenantUserPrincipal principal = samplePrincipal(RoleCode.AGENT);

        JwtTokenService.IssuedToken valid = tokenService.issueToken(principal);
        JwtClaims parsed = tokenService.parseAndValidate(valid.accessToken());
        assertThat(parsed.userId()).isEqualTo(principal.getUserId());
        assertThat(parsed.tenantId()).isEqualTo(principal.getTenantId());
        assertThat(parsed.tenantMembershipId()).isEqualTo(principal.getTenantMembershipId());
        assertThat(parsed.role()).isEqualTo(RoleCode.AGENT);
        assertThat(parsed.tokenId()).isEqualTo(valid.tokenId());

        // Tampered token rejected
        String tampered = valid.accessToken().substring(0, valid.accessToken().length() - 2) + "XX";
        assertThatThrownBy(() -> tokenService.parseAndValidate(tampered))
                .isInstanceOf(InvalidJwtException.class);

        // Expired token rejected
        JwtTokenService.IssuedToken expired = tokenService.issueToken(principal, Duration.ofSeconds(-5));
        assertThatThrownBy(() -> tokenService.parseAndValidate(expired.accessToken()))
                .isInstanceOf(InvalidJwtException.class);
    }

    private TenantUserPrincipal samplePrincipal(RoleCode role) {
        return new TenantUserPrincipal(
                UUID.randomUUID(),
                UUID.randomUUID(),
                UUID.randomUUID(),
                role,
                true,
                MembershipStatus.ACTIVE,
                TenantStatus.ACTIVE,
                "user@acme.test",
                "Test User",
                "acme",
                "Acme Corporation",
                UUID.randomUUID(),
                Instant.now().plusSeconds(3600)
        );
    }
}
