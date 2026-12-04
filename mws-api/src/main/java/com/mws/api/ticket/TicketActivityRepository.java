package com.mws.api.ticket;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface TicketActivityRepository extends JpaRepository<TicketActivity, UUID> {

    List<TicketActivity> findByTenantIdAndTicketIdOrderByCreatedAtDesc(UUID tenantId, UUID ticketId);

    List<TicketActivity> findByTenantIdAndTicketIdOrderByCreatedAtAsc(UUID tenantId, UUID ticketId);

    @Query("""
            SELECT a FROM TicketActivity a
            WHERE a.tenantId = :tenantId
              AND a.ticketId = :ticketId
            ORDER BY a.createdAt ASC,
                     CASE a.actionType
                         WHEN com.mws.api.ticket.TicketActivityType.TICKET_CREATED THEN 1
                         WHEN com.mws.api.ticket.TicketActivityType.TICKET_ASSIGNED THEN 2
                         WHEN com.mws.api.ticket.TicketActivityType.TICKET_REASSIGNED THEN 3
                         WHEN com.mws.api.ticket.TicketActivityType.PRIORITY_CHANGED THEN 4
                         WHEN com.mws.api.ticket.TicketActivityType.STATUS_CHANGED THEN 5
                         ELSE 6
                     END ASC,
                     a.id ASC
            """)
    List<TicketActivity> findChronologicalByTenantIdAndTicketId(
            @Param("tenantId") UUID tenantId,
            @Param("ticketId") UUID ticketId
    );
}
