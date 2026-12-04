package com.mws.api.ticket.dto;

import com.mws.api.ticket.TicketPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateTicketRequest(
        @NotBlank(message = "Title is required.")
        @Size(min = 3, max = 200, message = "Title must be between 3 and 200 characters.")
        String title,

        @NotBlank(message = "Description is required.")
        @Size(min = 5, max = 10000, message = "Description must be between 5 and 10000 characters.")
        String description,

        TicketPriority priority
) {
}
