package com.mws.api.tenant;

import com.mws.api.common.exception.ResourceNotFoundException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class TenantSequenceService {

    private final JdbcTemplate jdbcTemplate;

    public TenantSequenceService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Atomically reserves and returns the next sequential ticket number for the specified tenant.
     * Executes inside the caller's database transaction using PostgreSQL row-level locking on tenants.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public long allocateNextTicketNumber(UUID tenantId) {
        try {
            Long allocated = jdbcTemplate.queryForObject(
                    """
                    UPDATE tenants
                    SET next_ticket_number = next_ticket_number + 1
                    WHERE id = ?
                    RETURNING next_ticket_number - 1
                    """,
                    Long.class,
                    tenantId
            );
            if (allocated == null) {
                throw new ResourceNotFoundException("Tenant not found.");
            }
            return allocated;
        } catch (EmptyResultDataAccessException ex) {
            throw new ResourceNotFoundException("Tenant not found.");
        }
    }
}
