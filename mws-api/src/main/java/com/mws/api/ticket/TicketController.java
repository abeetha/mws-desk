package com.mws.api.ticket;

import com.mws.api.common.PageResponse;
import com.mws.api.ticket.dto.AssignTicketRequest;
import com.mws.api.ticket.dto.CreateTicketRequest;
import com.mws.api.ticket.dto.TicketActivityResponse;
import com.mws.api.ticket.dto.TicketResponse;
import com.mws.api.ticket.dto.UpdateTicketPriorityRequest;
import com.mws.api.ticket.dto.UpdateTicketStatusRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
    public ResponseEntity<TicketResponse> createTicket(@Valid @RequestBody CreateTicketRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketService.createTicket(request));
    }

    @GetMapping
    public ResponseEntity<PageResponse<TicketResponse>> listTickets(
            @RequestParam(name = "status", required = false) TicketStatus status,
            @RequestParam(name = "priority", required = false) TicketPriority priority,
            @RequestParam(name = "assignedToMe", required = false) Boolean assignedToMe,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size,
            @RequestParam(name = "sortBy", defaultValue = "createdAt") String sortBy,
            @RequestParam(name = "sortDir", defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(
                ticketService.listTickets(status, priority, assignedToMe, page, size, sortBy, sortDir)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<TicketResponse> getTicket(@PathVariable("id") UUID id) {
        return ResponseEntity.ok(ticketService.getTicket(id));
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<TicketResponse> assignTicket(
            @PathVariable("id") UUID id,
            @Valid @RequestBody AssignTicketRequest request
    ) {
        return ResponseEntity.ok(ticketService.assignTicket(id, request));
    }

    @PatchMapping("/{id}/priority")
    public ResponseEntity<TicketResponse> updatePriority(
            @PathVariable("id") UUID id,
            @Valid @RequestBody UpdateTicketPriorityRequest request
    ) {
        return ResponseEntity.ok(ticketService.updatePriority(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TicketResponse> updateStatus(
            @PathVariable("id") UUID id,
            @Valid @RequestBody UpdateTicketStatusRequest request
    ) {
        return ResponseEntity.ok(ticketService.updateStatus(id, request));
    }

    @GetMapping("/{id}/activities")
    public ResponseEntity<List<TicketActivityResponse>> listActivities(@PathVariable("id") UUID id) {
        return ResponseEntity.ok(ticketService.listActivities(id));
    }
}
