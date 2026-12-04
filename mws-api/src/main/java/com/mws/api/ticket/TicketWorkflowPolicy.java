package com.mws.api.ticket;

import com.mws.api.common.exception.InvalidTicketTransitionException;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.Map;
import java.util.Set;

/**
 * Enforces the linear MVP ticket status workflow:
 * OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED
 * Reopening and stage skipping are explicitly disallowed.
 */
@Component
public class TicketWorkflowPolicy {

    private static final Map<TicketStatus, Set<TicketStatus>> ALLOWED_TRANSITIONS;

    static {
        Map<TicketStatus, Set<TicketStatus>> map = new EnumMap<>(TicketStatus.class);
        map.put(TicketStatus.OPEN, Set.of(TicketStatus.ASSIGNED));
        map.put(TicketStatus.ASSIGNED, Set.of(TicketStatus.IN_PROGRESS));
        map.put(TicketStatus.IN_PROGRESS, Set.of(TicketStatus.RESOLVED));
        map.put(TicketStatus.RESOLVED, Set.of(TicketStatus.CLOSED));
        map.put(TicketStatus.CLOSED, Set.of());
        ALLOWED_TRANSITIONS = Map.copyOf(map);
    }

    public boolean canTransition(TicketStatus from, TicketStatus to) {
        if (from == null || to == null) {
            return false;
        }
        return ALLOWED_TRANSITIONS.getOrDefault(from, Set.of()).contains(to);
    }

    public void validateTransition(TicketStatus from, TicketStatus to) {
        if (!canTransition(from, to)) {
            throw new InvalidTicketTransitionException(
                    "Invalid ticket status transition from " + from + " to " + to + "."
            );
        }
    }

    public Set<TicketStatus> allowedNextStatuses(TicketStatus currentStatus) {
        if (currentStatus == null) {
            return Set.of();
        }
        return ALLOWED_TRANSITIONS.getOrDefault(currentStatus, Set.of());
    }

    public boolean isAssignable(TicketStatus currentStatus) {
        return currentStatus != null
                && currentStatus != TicketStatus.RESOLVED
                && currentStatus != TicketStatus.CLOSED;
    }

    public boolean isPriorityMutable(TicketStatus currentStatus) {
        return currentStatus != null && currentStatus != TicketStatus.CLOSED;
    }
}
