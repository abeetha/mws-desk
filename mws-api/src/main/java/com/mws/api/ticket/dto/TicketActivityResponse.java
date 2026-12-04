package com.mws.api.ticket.dto;

import com.mws.api.ticket.TicketActivity;
import com.mws.api.ticket.TicketActivityType;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record TicketActivityResponse(
        UUID id,
        UUID tenantId,
        UUID ticketId,
        UUID actorUserId,
        UserSummaryResponse actor,
        TicketActivityType actionType,
        String fromValue,
        String toValue,
        Map<String, Object> details,
        Instant createdAt
) {
    public static TicketActivityResponse from(TicketActivity activity, UserSummaryResponse actor) {
        return new TicketActivityResponse(
                activity.getId(),
                activity.getTenantId(),
                activity.getTicketId(),
                activity.getActorUserId(),
                actor,
                activity.getActionType(),
                activity.getFromValue(),
                activity.getToValue(),
                activity.getDetails(),
                activity.getCreatedAt()
        );
    }
}
