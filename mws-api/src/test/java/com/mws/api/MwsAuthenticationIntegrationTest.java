package com.mws.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.mws.api.security.JwtTokenService;
import com.mws.api.security.TenantUserPrincipal;
import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantStatus;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class MwsAuthenticationIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void validLoginReturnsJwtAndMeReturnsServerSideTenantPrincipal() {
        ResponseEntity<JsonNode> loginResponse = restTemplate.postForEntity(
                "/api/v1/auth/login",
                Map.of("email", acme.admin().getEmail(), "password", TEST_PASSWORD),
                JsonNode.class
        );

        assertThat(loginResponse.getStatusCode().value()).isEqualTo(200);
        JsonNode body = loginResponse.getBody();
        assertThat(body).isNotNull();
        assertThat(body.get("tokenType").asText()).isEqualTo("Bearer");
        assertThat(body.get("accessToken").asText()).isNotBlank();
        assertThat(body.get("user").get("userId").asText()).isEqualTo(acme.admin().getId().toString());
        assertThat(body.get("user").get("tenantId").asText()).isEqualTo(acme.tenant().getId().toString());
        assertThat(body.get("user").get("tenantMembershipId").asText())
                .isEqualTo(acme.adminMembership().getId().toString());
        assertThat(body.get("user").get("role").asText()).isEqualTo("TENANT_ADMIN");
        assertThat(body.get("user").get("userStatus").asText()).isEqualTo("ACTIVE");

        String token = body.get("accessToken").asText();
        ResponseEntity<JsonNode> meResponse = exchangeJson(HttpMethod.GET, "/api/v1/auth/me", token, null);
        assertThat(meResponse.getStatusCode().value()).isEqualTo(200);
        JsonNode me = meResponse.getBody();
        assertThat(me).isNotNull();
        assertThat(me.get("userId").asText()).isEqualTo(acme.admin().getId().toString());
        assertThat(me.get("tenantId").asText()).isEqualTo(acme.tenant().getId().toString());
        assertThat(me.get("tenantSlug").asText()).isEqualTo("acme");
        assertThat(me.get("role").asText()).isEqualTo("TENANT_ADMIN");
        assertThat(me.get("userStatus").asText()).isEqualTo("ACTIVE");
    }

    @Test
    void invalidPasswordIsRejectedWith401() {
        ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                "/api/v1/auth/login",
                Map.of("email", acme.admin().getEmail(), "password", "WrongPassword!999"),
                JsonNode.class
        );

        assertThat(response.getStatusCode().value()).isEqualTo(401);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().get("code").asText()).isEqualTo("UNAUTHORIZED");
    }

    @Test
    void inactiveUserAndSuspendedMembershipAreRejected() {
        // Inactive user rejected on login
        ResponseEntity<JsonNode> inactiveLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                Map.of("email", acme.inactiveUser().getEmail(), "password", TEST_PASSWORD),
                JsonNode.class
        );
        assertThat(inactiveLogin.getStatusCode().value()).isEqualTo(401);

        // Suspended membership rejected on login
        ResponseEntity<JsonNode> suspendedLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                Map.of("email", acme.suspendedMemberUser().getEmail(), "password", TEST_PASSWORD),
                JsonNode.class
        );
        assertThat(suspendedLogin.getStatusCode().value()).isEqualTo(401);

        // Active user deactivated AFTER token issuance is immediately blocked on next API call
        String token = loginAndGetToken(acme.requester1().getEmail(), TEST_PASSWORD);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/auth/me", token, null).getStatusCode().value())
                .isEqualTo(200);

        jdbcTemplate.update("UPDATE users SET active = FALSE WHERE id = ?", acme.requester1().getId());

        ResponseEntity<JsonNode> afterDeactivation = exchangeJson(HttpMethod.GET, "/api/v1/auth/me", token, null);
        assertThat(afterDeactivation.getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void expiredTamperedAndMissingJwtTokensAreRejectedWith401() {
        // Missing token
        ResponseEntity<JsonNode> noAuth = exchangeJson(HttpMethod.GET, "/api/v1/tickets", null, null);
        assertThat(noAuth.getStatusCode().value()).isEqualTo(401);

        // Malformed token
        ResponseEntity<JsonNode> malformed = exchangeJson(HttpMethod.GET, "/api/v1/auth/me", "not.a.jwt", null);
        assertThat(malformed.getStatusCode().value()).isEqualTo(401);

        // Tampered token
        String validToken = loginAndGetToken(acme.agent1().getEmail(), TEST_PASSWORD);
        String tampered = validToken.substring(0, validToken.length() - 4) + "AAAA";
        ResponseEntity<JsonNode> tamperedRes = exchangeJson(HttpMethod.GET, "/api/v1/auth/me", tampered, null);
        assertThat(tamperedRes.getStatusCode().value()).isEqualTo(401);

        // Expired token signed with real server key
        TenantUserPrincipal principal = new TenantUserPrincipal(
                acme.agent1().getId(),
                acme.tenant().getId(),
                acme.agent1Membership().getId(),
                RoleCode.AGENT,
                true,
                MembershipStatus.ACTIVE,
                TenantStatus.ACTIVE,
                acme.agent1().getEmail(),
                acme.agent1().getFullName(),
                acme.tenant().getSlug(),
                acme.tenant().getName(),
                UUID.randomUUID(),
                Instant.now().minusSeconds(60)
        );
        JwtTokenService.IssuedToken expired = jwtTokenService.issueToken(principal, Duration.ofSeconds(-10));
        ResponseEntity<JsonNode> expiredRes = exchangeJson(
                HttpMethod.GET, "/api/v1/auth/me", expired.accessToken(), null
        );
        assertThat(expiredRes.getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void logoutPersistsRevokedTokenInPostgresAndInvalidatesSubsequentRequests() {
        String token = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/auth/me", token, null).getStatusCode().value())
                .isEqualTo(200);

        ResponseEntity<JsonNode> logoutResponse = exchangeJson(HttpMethod.POST, "/api/v1/auth/logout", token, null);
        assertThat(logoutResponse.getStatusCode().value()).isEqualTo(204);

        Integer revokedCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM revoked_tokens WHERE tenant_id = ? AND user_id = ?",
                Integer.class,
                acme.tenant().getId(),
                acme.admin().getId()
        );
        assertThat(revokedCount).isEqualTo(1);

        // Reusing revoked JWT must fail with 401
        ResponseEntity<JsonNode> afterLogout = exchangeJson(HttpMethod.GET, "/api/v1/auth/me", token, null);
        assertThat(afterLogout.getStatusCode().value()).isEqualTo(401);
    }
}
