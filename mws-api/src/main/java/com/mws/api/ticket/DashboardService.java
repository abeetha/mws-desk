package com.mws.api.ticket;

import com.mws.api.security.TenantContext;
import com.mws.api.security.TenantUserPrincipal;
import com.mws.api.ticket.dto.DashboardMetricsResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DashboardService {

    private final TicketRepository ticketRepository;

    public DashboardService(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT', 'REQUESTER')")
    public DashboardMetricsResponse getMetrics() {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();

        List<Object[]> statusRows;
        List<Object[]> priorityRows;
        String scope;
        long unassignedOpen;

        switch (principal.getRole()) {
            case TENANT_ADMIN -> {
                scope = "TENANT_ALL";
                statusRows = ticketRepository.countByStatusForTenant(tenantId);
                priorityRows = ticketRepository.countByPriorityForTenant(tenantId);
                unassignedOpen = ticketRepository.countUnassignedOpenForTenant(tenantId);
            }
            case AGENT -> {
                scope = "AGENT_AUTHORIZED";
                statusRows = ticketRepository.countByStatusForAgent(tenantId, principal.getUserId());
                priorityRows = ticketRepository.countByPriorityForAgent(tenantId, principal.getUserId());
                unassignedOpen = 0L;
            }
            case REQUESTER -> {
                scope = "REQUESTER_OWN";
                statusRows = ticketRepository.countByStatusForRequester(tenantId, principal.getUserId());
                priorityRows = ticketRepository.countByPriorityForRequester(tenantId, principal.getUserId());
                unassignedOpen = 0L;
            }
            default -> throw new IllegalStateException("Unexpected role: " + principal.getRole());
        }

        Map<TicketStatus, Long> statusCounts = new EnumMap<>(TicketStatus.class);
        for (TicketStatus status : TicketStatus.values()) {
            statusCounts.put(status, 0L);
        }
        long total = 0L;
        for (Object[] row : statusRows) {
            TicketStatus status = (TicketStatus) row[0];
            long count = ((Number) row[1]).longValue();
            statusCounts.put(status, count);
            total += count;
        }

        if (principal.isRequester()) {
            unassignedOpen = statusCounts.get(TicketStatus.OPEN);
        }

        Map<TicketPriority, Long> priorityCounts = new EnumMap<>(TicketPriority.class);
        for (TicketPriority priority : TicketPriority.values()) {
            priorityCounts.put(priority, 0L);
        }
        for (Object[] row : priorityRows) {
            TicketPriority priority = (TicketPriority) row[0];
            long count = ((Number) row[1]).longValue();
            priorityCounts.put(priority, count);
        }

        return new DashboardMetricsResponse(
                tenantId,
                principal.getTenantSlug(),
                scope,
                total,
                statusCounts.get(TicketStatus.OPEN),
                statusCounts.get(TicketStatus.ASSIGNED),
                statusCounts.get(TicketStatus.IN_PROGRESS),
                statusCounts.get(TicketStatus.RESOLVED),
                statusCounts.get(TicketStatus.CLOSED),
                unassignedOpen,
                statusCounts,
                priorityCounts
        );
    }
}
