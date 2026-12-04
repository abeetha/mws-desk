package com.mws.api.ticket;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ticket_assignments")
public class TicketAssignment {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private UUID tenantId;

    @Column(name = "ticket_id", nullable = false, updatable = false)
    private UUID ticketId;

    @Column(name = "assignee_user_id", nullable = false, updatable = false)
    private UUID assigneeUserId;

    @Column(name = "assigned_by_user_id", nullable = false, updatable = false)
    private UUID assignedByUserId;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "assigned_at", nullable = false, updatable = false)
    private Instant assignedAt;

    @Column(name = "unassigned_at")
    private Instant unassignedAt;

    protected TicketAssignment() {
    }

    public TicketAssignment(
            UUID tenantId,
            UUID ticketId,
            UUID assigneeUserId,
            UUID assignedByUserId,
            String note
    ) {
        this.tenantId = tenantId;
        this.ticketId = ticketId;
        this.assigneeUserId = assigneeUserId;
        this.assignedByUserId = assignedByUserId;
        this.active = true;
        this.note = note;
    }

    @PrePersist
    void prePersist() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        if (this.assignedAt == null) {
            this.assignedAt = Instant.now();
        }
    }

    public void deactivate(Instant when) {
        this.active = false;
        this.unassignedAt = when;
    }

    public UUID getId() {
        return id;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public UUID getTicketId() {
        return ticketId;
    }

    public UUID getAssigneeUserId() {
        return assigneeUserId;
    }

    public UUID getAssignedByUserId() {
        return assignedByUserId;
    }

    public boolean isActive() {
        return active;
    }

    public String getNote() {
        return note;
    }

    public Instant getAssignedAt() {
        return assignedAt;
    }

    public Instant getUnassignedAt() {
        return unassignedAt;
    }
}
