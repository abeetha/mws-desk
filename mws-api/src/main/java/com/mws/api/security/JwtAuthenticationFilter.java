package com.mws.api.security;

import com.mws.api.common.exception.AuthenticationFailedException;
import com.mws.api.common.exception.InvalidJwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtTokenService jwtTokenService;
    private final RevokedTokenRepository revokedTokenRepository;
    private final TenantPrincipalService tenantPrincipalService;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;

    public JwtAuthenticationFilter(
            JwtTokenService jwtTokenService,
            RevokedTokenRepository revokedTokenRepository,
            TenantPrincipalService tenantPrincipalService,
            RestAuthenticationEntryPoint authenticationEntryPoint
    ) {
        this.jwtTokenService = jwtTokenService;
        this.revokedTokenRepository = revokedTokenRepository;
        this.tenantPrincipalService = tenantPrincipalService;
        this.authenticationEntryPoint = authenticationEntryPoint;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        // Ensure clean thread state before processing request
        TenantContext.clear();

        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        boolean isLoginEndpoint = "/api/v1/auth/login".equals(request.getRequestURI());
        try {
            if (!isLoginEndpoint && authHeader != null && authHeader.startsWith(BEARER_PREFIX)) {
                String token = authHeader.substring(BEARER_PREFIX.length()).trim();
                JwtClaims claims = jwtTokenService.parseAndValidate(token);

                if (revokedTokenRepository.existsById(claims.tokenId())) {
                    throw new InvalidJwtException("Authentication token has been revoked.");
                }

                TenantUserPrincipal principal = tenantPrincipalService.loadActivePrincipal(
                        claims.userId(),
                        claims.tenantId(),
                        claims.tenantMembershipId(),
                        claims.tokenId(),
                        claims.expiresAt()
                );

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        principal.getAuthorities()
                );
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                SecurityContext securityContext = SecurityContextHolder.createEmptyContext();
                securityContext.setAuthentication(authentication);
                SecurityContextHolder.setContext(securityContext);
                TenantContext.set(principal);
            }

            filterChain.doFilter(request, response);
        } catch (InvalidJwtException | AuthenticationFailedException ex) {
            TenantContext.clear();
            SecurityContextHolder.clearContext();
            authenticationEntryPoint.writeUnauthorized(request, response, ex.getMessage());
        } finally {
            TenantContext.clear();
            SecurityContextHolder.clearContext();
        }
    }
}
