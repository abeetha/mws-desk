package com.mws.api.security;

import com.mws.api.security.dto.AuthenticatedUserResponse;
import com.mws.api.security.dto.LoginRequest;
import com.mws.api.security.dto.LoginResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;

@Service
public class AuthService {

    private final TenantPrincipalService tenantPrincipalService;
    private final JwtTokenService jwtTokenService;
    private final RevokedTokenRepository revokedTokenRepository;

    public AuthService(
            TenantPrincipalService tenantPrincipalService,
            JwtTokenService jwtTokenService,
            RevokedTokenRepository revokedTokenRepository
    ) {
        this.tenantPrincipalService = tenantPrincipalService;
        this.jwtTokenService = jwtTokenService;
        this.revokedTokenRepository = revokedTokenRepository;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        TenantUserPrincipal principal = tenantPrincipalService.authenticateCredentials(
                request.email(),
                request.password(),
                request.tenantSlug()
        );

        JwtTokenService.IssuedToken issued = jwtTokenService.issueToken(principal);
        long expiresInSeconds = Math.max(0L, Duration.between(issued.issuedAt(), issued.expiresAt()).getSeconds());

        return new LoginResponse(
                issued.accessToken(),
                "Bearer",
                expiresInSeconds,
                issued.expiresAt(),
                AuthenticatedUserResponse.from(principal)
        );
    }

    public AuthenticatedUserResponse getCurrentUser() {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        return AuthenticatedUserResponse.from(principal);
    }

    @Transactional
    public void logout() {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        if (principal.getTokenId() != null && !revokedTokenRepository.existsById(principal.getTokenId())) {
            RevokedToken revoked = new RevokedToken(
                    principal.getTokenId(),
                    principal.getTenantId(),
                    principal.getUserId(),
                    principal.getTokenExpiresAt()
            );
            revokedTokenRepository.save(revoked);
        }
        TenantContext.clear();
        SecurityContextHolder.clearContext();
    }
}
