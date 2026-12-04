package com.mws.api.ticket.dto;

import com.mws.api.ticket.Ticket;
import com.mws.api.ticket.TicketPriority;
import com.mws.api.ticket.TicketStatus;

import java.time.Instant;
import java.util.UUID;

public record TicketResponse(
        UUID id,
        UUID tenantId,
        long ticketNumber,
        String title,
        String description,
        TicketStatus status,
        TicketPriority priority,
        UUID createdByUserId,
        UserSummaryResponse createdBy,
        UUID currentAssigneeUserId,
        UserSummaryResponse currentAssignee,
        long version,
        Instant createdAt,
        Instant updatedAt,
        Instant resolvedAt,
        Instant closedAt
) {
    public static TicketResponse from(
            Ticket ticket,
            UserSummaryResponse createdBy,
            UserSummaryResponse currentAssignee
    ) {
        return new TicketResponse(
                ticket.getId(),
                ticket.getTenantId(),
                ticket.getTicketNumber(),
                ticket.getTitle(),
                ticket.getDescription(),
                ticket.getStatus(),
                ticket.getPriority(),
                ticket.getCreatedByUserId(),
                createdBy,
                ticket.getCurrentAssigneeUserId(),
                currentAssignee,
                ticket.getVersion(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                ticket.getResolvedAt(),
                ticket.getClosedAt()
        );
    }
}
