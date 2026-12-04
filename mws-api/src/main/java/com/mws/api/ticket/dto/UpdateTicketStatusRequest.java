package com.mws.api.ticket.dto;

import com.mws.api.ticket.TicketStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateTicketStatusRequest(
        @NotNull(message = "Target status is required.")
        TicketStatus status,

        @Size(max = 1000, message = "Comment must not exceed 1000 characters.")
        String comment
) {
}
