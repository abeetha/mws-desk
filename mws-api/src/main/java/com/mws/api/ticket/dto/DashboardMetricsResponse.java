package com.mws.api.ticket.dto;

import com.mws.api.ticket.TicketPriority;
import com.mws.api.ticket.TicketStatus;

import java.util.Map;
import java.util.UUID;

public record DashboardMetricsResponse(
        UUID tenantId,
        String tenantSlug,
        String scope,
        long totalTickets,
        long openTickets,
        long assignedTickets,
        long inProgressTickets,
        long resolvedTickets,
        long closedTickets,
        long unassignedOpenTickets,
        Map<TicketStatus, Long> countsByStatus,
        Map<TicketPriority, Long> countsByPriority
) {
}
