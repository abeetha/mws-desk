package com.mws.api.ticket.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record AssignTicketRequest(
        @NotNull(message = "Assignee user ID is required.")
        UUID assigneeUserId,

        @Size(max = 1000, message = "Assignment note must not exceed 1000 characters.")
        String note
) {
}
