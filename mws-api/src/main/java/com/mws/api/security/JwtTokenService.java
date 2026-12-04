package com.mws.api.security;

import com.mws.api.common.exception.InvalidJwtException;
import com.mws.api.tenant.RoleCode;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtTokenService {

    private static final String CLAIM_TENANT_ID = "tid";
    private static final String CLAIM_MEMBERSHIP_ID = "tmid";
    private static final String CLAIM_ROLE = "role";

    private final JwtProperties jwtProperties;
    private final SecretKey signingKey;

    public JwtTokenService(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
        this.signingKey = Keys.hmacShaKeyFor(jwtProperties.getSecret().getBytes(StandardCharsets.UTF_8));
    }

    public IssuedToken issueToken(TenantUserPrincipal principal) {
        return issueToken(principal, Duration.ofMinutes(jwtProperties.getExpirationMinutes()));
    }

    public IssuedToken issueToken(TenantUserPrincipal principal, Duration ttl) {
        Instant now = Instant.now();
        Instant expiresAt = now.plus(ttl);
        UUID tokenId = UUID.randomUUID();

        String token = Jwts.builder()
                .id(tokenId.toString())
                .issuer(jwtProperties.getIssuer())
                .subject(principal.getUserId().toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .claim(CLAIM_TENANT_ID, principal.getTenantId().toString())
                .claim(CLAIM_MEMBERSHIP_ID, principal.getTenantMembershipId().toString())
                .claim(CLAIM_ROLE, principal.getRole().name())
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();

        return new IssuedToken(token, tokenId, now, expiresAt);
    }

    public JwtClaims parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            throw new InvalidJwtException("Missing authentication token.");
        }
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .requireIssuer(jwtProperties.getIssuer())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            UUID tokenId = parseUuidClaim(claims.getId(), "jti");
            UUID userId = parseUuidClaim(claims.getSubject(), "sub");
            UUID tenantId = parseUuidClaim(claims.get(CLAIM_TENANT_ID, String.class), CLAIM_TENANT_ID);
            UUID membershipId = parseUuidClaim(claims.get(CLAIM_MEMBERSHIP_ID, String.class), CLAIM_MEMBERSHIP_ID);
            String roleRaw = claims.get(CLAIM_ROLE, String.class);
            if (roleRaw == null || roleRaw.isBlank()) {
                throw new InvalidJwtException("Invalid authentication token claims.");
            }
            RoleCode role = RoleCode.valueOf(roleRaw);
            Date issuedAt = claims.getIssuedAt();
            Date expiration = claims.getExpiration();
            if (issuedAt == null || expiration == null) {
                throw new InvalidJwtException("Invalid authentication token timestamps.");
            }

            return new JwtClaims(
                    tokenId,
                    userId,
                    tenantId,
                    membershipId,
                    role,
                    issuedAt.toInstant(),
                    expiration.toInstant()
            );
        } catch (InvalidJwtException ex) {
            throw ex;
        } catch (JwtException | IllegalArgumentException ex) {
            throw new InvalidJwtException("Invalid or expired authentication token.", ex);
        }
    }

    private UUID parseUuidClaim(String raw, String claimName) {
        if (raw == null || raw.isBlank()) {
            throw new InvalidJwtException("Missing required token claim: " + claimName);
        }
        try {
            return UUID.fromString(raw);
        } catch (IllegalArgumentException ex) {
            throw new InvalidJwtException("Malformed token claim: " + claimName, ex);
        }
    }

    public record IssuedToken(String accessToken, UUID tokenId, Instant issuedAt, Instant expiresAt) {
    }
}
