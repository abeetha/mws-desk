package com.mws.api.ticket;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "ticket_activities")
public class TicketActivity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private UUID tenantId;

    @Column(name = "ticket_id", nullable = false, updatable = false)
    private UUID ticketId;

    @Column(name = "actor_user_id", nullable = false, updatable = false)
    private UUID actorUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "action_type", nullable = false, updatable = false, length = 40)
    private TicketActivityType actionType;

    @Column(name = "from_value", updatable = false, length = 120)
    private String fromValue;

    @Column(name = "to_value", updatable = false, length = 120)
    private String toValue;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "details", updatable = false, columnDefinition = "jsonb")
    private Map<String, Object> details;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected TicketActivity() {
    }

    public TicketActivity(
            UUID tenantId,
            UUID ticketId,
            UUID actorUserId,
            TicketActivityType actionType,
            String fromValue,
            String toValue,
            Map<String, Object> details
    ) {
        this.tenantId = tenantId;
        this.ticketId = ticketId;
        this.actorUserId = actorUserId;
        this.actionType = actionType;
        this.fromValue = fromValue;
        this.toValue = toValue;
        this.details = details;
    }

    @PrePersist
    void prePersist() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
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

    public UUID getActorUserId() {
        return actorUserId;
    }

    public TicketActivityType getActionType() {
        return actionType;
    }

    public String getFromValue() {
        return fromValue;
    }

    public String getToValue() {
        return toValue;
    }

    public Map<String, Object> getDetails() {
        return details;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
