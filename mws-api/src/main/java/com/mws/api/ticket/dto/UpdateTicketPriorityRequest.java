package com.mws.api.ticket.dto;

import com.mws.api.ticket.TicketPriority;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateTicketPriorityRequest(
        @NotNull(message = "Priority is required.")
        TicketPriority priority,

        @Size(max = 500, message = "Reason must not exceed 500 characters.")
        String reason
) {
}
