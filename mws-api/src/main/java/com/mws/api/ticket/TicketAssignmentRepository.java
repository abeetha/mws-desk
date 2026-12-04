package com.mws.api.ticket;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TicketAssignmentRepository extends JpaRepository<TicketAssignment, UUID> {

    Optional<TicketAssignment> findByTenantIdAndTicketIdAndActiveTrue(UUID tenantId, UUID ticketId);

    List<TicketAssignment> findByTenantIdAndTicketIdOrderByAssignedAtDesc(UUID tenantId, UUID ticketId);

    long countByTenantIdAndTicketIdAndActiveTrue(UUID tenantId, UUID ticketId);

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("""
            UPDATE TicketAssignment ta
            SET ta.active = false, ta.unassignedAt = :now
            WHERE ta.tenantId = :tenantId
              AND ta.ticketId = :ticketId
              AND ta.active = true
            """)
    int deactivateActiveByTenantIdAndTicketId(
            @Param("tenantId") UUID tenantId,
            @Param("ticketId") UUID ticketId,
            @Param("now") Instant now
    );
}
