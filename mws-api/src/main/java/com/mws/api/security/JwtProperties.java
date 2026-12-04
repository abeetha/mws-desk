package com.mws.api.security;

import jakarta.annotation.PostConstruct;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

@Component
@ConfigurationProperties(prefix = "mws.jwt")
public class JwtProperties {

    private static final int MIN_SECRET_BYTES = 32;
    private static final List<String> FORBIDDEN_PROD_MARKERS = List.of(
            "replace-with",
            "change-before-prod",
            "changeme",
            "local-dev",
            "test-suite",
            "test-only"
    );

    private final Environment environment;

    private String secret;
    private String issuer = "mws-api";
    private long expirationMinutes = 480;

    public JwtProperties(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void validate() {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                    "MWS_JWT_SECRET must be configured and non-empty. Insecure fallback secrets are not permitted.");
        }
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "MWS_JWT_SECRET must be at least " + MIN_SECRET_BYTES + " UTF-8 bytes for HS256 signing.");
        }
        if (expirationMinutes <= 0) {
            throw new IllegalStateException("mws.jwt.expiration-minutes must be a positive integer.");
        }
        if (issuer == null || issuer.isBlank()) {
            throw new IllegalStateException("mws.jwt.issuer must not be blank.");
        }

        boolean isProd = environment.acceptsProfiles(Profiles.of("prod"));
        if (isProd) {
            String lowered = secret.toLowerCase(Locale.ROOT);
            for (String marker : FORBIDDEN_PROD_MARKERS) {
                if (lowered.contains(marker)) {
                    throw new IllegalStateException(
                            "Insecure placeholder or development JWT secret is forbidden in the prod profile.");
                }
            }
        }
    }

    public String getSecret() {
        return secret;
    }

    public void setSecret(String secret) {
        this.secret = secret;
    }

    public String getIssuer() {
        return issuer;
    }

    public void setIssuer(String issuer) {
        this.issuer = issuer;
    }

    public long getExpirationMinutes() {
        return expirationMinutes;
    }

    public void setExpirationMinutes(long expirationMinutes) {
        this.expirationMinutes = expirationMinutes;
    }
}
