package com.mws.api.ticket;

import org.springframework.data.jpa.domain.Specification;

import java.util.Objects;
import java.util.UUID;

public final class TicketSpecifications {

    private TicketSpecifications() {
    }

    public static Specification<Ticket> belongsToTenant(UUID tenantId) {
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        return (root, query, cb) -> cb.equal(root.get("tenantId"), tenantId);
    }

    public static Specification<Ticket> assignedTo(UUID assigneeUserId) {
        Objects.requireNonNull(assigneeUserId, "assigneeUserId must not be null");
        return (root, query, cb) -> cb.equal(root.get("currentAssigneeUserId"), assigneeUserId);
    }

    public static Specification<Ticket> createdBy(UUID requesterUserId) {
        Objects.requireNonNull(requesterUserId, "requesterUserId must not be null");
        return (root, query, cb) -> cb.equal(root.get("createdByUserId"), requesterUserId);
    }

    public static Specification<Ticket> assignedToOrCreatedBy(UUID userId) {
        Objects.requireNonNull(userId, "userId must not be null");
        return (root, query, cb) -> cb.or(
                cb.equal(root.get("currentAssigneeUserId"), userId),
                cb.equal(root.get("createdByUserId"), userId)
        );
    }

    public static Specification<Ticket> hasStatus(TicketStatus status) {
        return (root, query, cb) -> status == null ? cb.conjunction() : cb.equal(root.get("status"), status);
    }

    public static Specification<Ticket> hasPriority(TicketPriority priority) {
        return (root, query, cb) -> priority == null ? cb.conjunction() : cb.equal(root.get("priority"), priority);
    }
}
