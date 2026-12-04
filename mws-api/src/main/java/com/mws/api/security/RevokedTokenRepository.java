package com.mws.api.security;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.UUID;

public interface RevokedTokenRepository extends JpaRepository<RevokedToken, UUID> {

    long deleteByExpiresAtBefore(Instant cutoff);
}
