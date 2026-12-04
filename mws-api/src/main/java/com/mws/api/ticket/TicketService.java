package com.mws.api.ticket;

import com.mws.api.common.PageResponse;
import com.mws.api.common.exception.BadRequestException;
import com.mws.api.common.exception.InvalidTicketTransitionException;
import com.mws.api.common.exception.ResourceNotFoundException;
import com.mws.api.security.TenantContext;
import com.mws.api.security.TenantUserPrincipal;
import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.TenantMembership;
import com.mws.api.tenant.TenantMembershipRepository;
import com.mws.api.tenant.TenantSequenceService;
import com.mws.api.ticket.dto.AssignTicketRequest;
import com.mws.api.ticket.dto.CreateTicketRequest;
import com.mws.api.ticket.dto.TicketActivityResponse;
import com.mws.api.ticket.dto.TicketResponse;
import com.mws.api.ticket.dto.UpdateTicketPriorityRequest;
import com.mws.api.ticket.dto.UpdateTicketStatusRequest;
import com.mws.api.ticket.dto.UserSummaryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class TicketService {

    private static final String TICKET_NOT_FOUND_MESSAGE = "Ticket not found.";
    private static final String INVALID_ASSIGNEE_MESSAGE = "Assignee is not an active eligible agent in the current tenant.";
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt", "updatedAt", "ticketNumber", "priority", "status"
    );

    private final TicketRepository ticketRepository;
    private final TicketAssignmentRepository ticketAssignmentRepository;
    private final TicketActivityRepository ticketActivityRepository;
    private final TenantMembershipRepository membershipRepository;
    private final TenantSequenceService tenantSequenceService;
    private final TicketWorkflowPolicy workflowPolicy;

    public TicketService(
            TicketRepository ticketRepository,
            TicketAssignmentRepository ticketAssignmentRepository,
            TicketActivityRepository ticketActivityRepository,
            TenantMembershipRepository membershipRepository,
            TenantSequenceService tenantSequenceService,
            TicketWorkflowPolicy workflowPolicy
    ) {
        this.ticketRepository = ticketRepository;
        this.ticketAssignmentRepository = ticketAssignmentRepository;
        this.ticketActivityRepository = ticketActivityRepository;
        this.membershipRepository = membershipRepository;
        this.tenantSequenceService = tenantSequenceService;
        this.workflowPolicy = workflowPolicy;
    }

    @Transactional
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT', 'REQUESTER')")
    public TicketResponse createTicket(CreateTicketRequest request) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();
        UUID actorUserId = principal.getUserId();

        long ticketNumber = tenantSequenceService.allocateNextTicketNumber(tenantId);
        TicketPriority priority = request.priority() != null ? request.priority() : TicketPriority.MEDIUM;

        Ticket ticket = ticketRepository.saveAndFlush(new Ticket(
                tenantId,
                ticketNumber,
                request.title().trim(),
                request.description().trim(),
                priority,
                actorUserId
        ));

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("ticketNumber", ticketNumber);
        details.put("priority", ticket.getPriority().name());

        ticketActivityRepository.save(new TicketActivity(
                tenantId,
                ticket.getId(),
                actorUserId,
                TicketActivityType.TICKET_CREATED,
                null,
                TicketStatus.OPEN.name(),
                details
        ));

        return toSingleResponse(ticket, tenantId);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT', 'REQUESTER')")
    public PageResponse<TicketResponse> listTickets(
            TicketStatus status,
            TicketPriority priority,
            Boolean assignedToMe,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();
        Pageable pageable = buildSafePageable(page, size, sortBy, sortDir);

        Page<Ticket> ticketPage;
        boolean hasFilters = status != null || priority != null || Boolean.TRUE.equals(assignedToMe);

        if (!hasFilters) {
            ticketPage = switch (principal.getRole()) {
                case TENANT_ADMIN -> ticketRepository.findByTenantId(tenantId, pageable);
                case AGENT -> ticketRepository.findAuthorizedAgentTicketsByTenantId(
                        tenantId, principal.getUserId(), pageable);
                case REQUESTER -> ticketRepository.findByTenantIdAndRequesterId(
                        tenantId, principal.getUserId(), pageable);
            };
        } else {
            Specification<Ticket> spec = Specification.where(TicketSpecifications.belongsToTenant(tenantId));
            spec = switch (principal.getRole()) {
                case TENANT_ADMIN -> Boolean.TRUE.equals(assignedToMe)
                        ? spec.and(TicketSpecifications.assignedTo(principal.getUserId()))
                        : spec;
                case AGENT -> Boolean.TRUE.equals(assignedToMe)
                        ? spec.and(TicketSpecifications.assignedTo(principal.getUserId()))
                        : spec.and(TicketSpecifications.assignedToOrCreatedBy(principal.getUserId()));
                case REQUESTER -> spec.and(TicketSpecifications.createdBy(principal.getUserId()));
            };
            spec = spec.and(TicketSpecifications.hasStatus(status))
                    .and(TicketSpecifications.hasPriority(priority));
            ticketPage = ticketRepository.findAll(spec, pageable);
        }

        Map<UUID, UserSummaryResponse> userSummaries = loadUserSummaries(tenantId, ticketPage.getContent());
        Page<TicketResponse> responsePage = ticketPage.map(ticket -> TicketResponse.from(
                ticket,
                userSummaries.get(ticket.getCreatedByUserId()),
                ticket.getCurrentAssigneeUserId() != null ? userSummaries.get(ticket.getCurrentAssigneeUserId()) : null
        ));
        return PageResponse.from(responsePage);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT', 'REQUESTER')")
    public TicketResponse getTicket(UUID ticketId) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        Ticket ticket = loadAuthorizedTicketForRead(ticketId, principal);
        return toSingleResponse(ticket, principal.getTenantId());
    }

    @Transactional
    @PreAuthorize("hasRole('TENANT_ADMIN')")
    public TicketResponse assignTicket(UUID ticketId, AssignTicketRequest request) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();
        UUID actorUserId = principal.getUserId();

        // Pessimistic row lock serializes concurrent assignments on the same ticket
        Ticket ticket = ticketRepository.findByIdAndTenantIdForUpdate(ticketId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException(TICKET_NOT_FOUND_MESSAGE));

        if (!workflowPolicy.isAssignable(ticket.getStatus())) {
            throw new InvalidTicketTransitionException(
                    "Cannot assign a ticket that is already " + ticket.getStatus() + "."
            );
        }

        TenantMembership assigneeMembership = validateAssignableTenantMember(tenantId, request.assigneeUserId());
        UUID assigneeUserId = assigneeMembership.getUser().getId();
        UUID previousAssigneeId = ticket.getCurrentAssigneeUserId();

        if (assigneeUserId.equals(previousAssigneeId)
                && ticketAssignmentRepository.findByTenantIdAndTicketIdAndActiveTrue(tenantId, ticket.getId()).isPresent()) {
            return toSingleResponse(ticket, tenantId);
        }

        Instant now = Instant.now();
        String note = request.note() != null && !request.note().isBlank() ? request.note().trim() : null;

        // Deactivate any active assignment and flush before inserting the new active assignment
        ticketAssignmentRepository.deactivateActiveByTenantIdAndTicketId(tenantId, ticket.getId(), now);

        ticketAssignmentRepository.saveAndFlush(new TicketAssignment(
                tenantId,
                ticket.getId(),
                assigneeUserId,
                actorUserId,
                note
        ));

        ticket.setCurrentAssigneeUserId(assigneeUserId);

        boolean transitionedFromOpen = false;
        if (ticket.getStatus() == TicketStatus.OPEN) {
            workflowPolicy.validateTransition(TicketStatus.OPEN, TicketStatus.ASSIGNED);
            ticket.setStatus(TicketStatus.ASSIGNED);
            transitionedFromOpen = true;
        }

        ticketRepository.saveAndFlush(ticket);

        Map<String, Object> assignmentDetails = new LinkedHashMap<>();
        assignmentDetails.put("assigneeEmail", assigneeMembership.getUser().getEmail());
        assignmentDetails.put("assigneeName", assigneeMembership.getUser().getFullName());
        if (note != null) {
            assignmentDetails.put("note", note);
        }

        TicketActivityType assignmentActivityType = previousAssigneeId == null
                ? TicketActivityType.TICKET_ASSIGNED
                : TicketActivityType.TICKET_REASSIGNED;

        ticketActivityRepository.save(new TicketActivity(
                tenantId,
                ticket.getId(),
                actorUserId,
                assignmentActivityType,
                previousAssigneeId != null ? previousAssigneeId.toString() : null,
                assigneeUserId.toString(),
                assignmentDetails
        ));

        if (transitionedFromOpen) {
            Map<String, Object> statusDetails = new LinkedHashMap<>();
            statusDetails.put("reason", "Ticket assigned to agent");
            statusDetails.put("assigneeUserId", assigneeUserId.toString());
            ticketActivityRepository.save(new TicketActivity(
                    tenantId,
                    ticket.getId(),
                    actorUserId,
                    TicketActivityType.STATUS_CHANGED,
                    TicketStatus.OPEN.name(),
                    TicketStatus.ASSIGNED.name(),
                    statusDetails
            ));
        }

        return toSingleResponse(ticket, tenantId);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT')")
    public TicketResponse updatePriority(UUID ticketId, UpdateTicketPriorityRequest request) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();

        Ticket ticket = ticketRepository.findByIdAndTenantIdForUpdate(ticketId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException(TICKET_NOT_FOUND_MESSAGE));

        enforceAgentAssignedToTicket(principal, ticket, "Agents may only update priority on tickets assigned to them.");

        if (!workflowPolicy.isPriorityMutable(ticket.getStatus())) {
            throw new InvalidTicketTransitionException("Cannot change priority of a CLOSED ticket.");
        }

        TicketPriority previousPriority = ticket.getPriority();
        TicketPriority targetPriority = request.priority();

        if (previousPriority != targetPriority) {
            ticket.setPriority(targetPriority);
            ticketRepository.saveAndFlush(ticket);

            Map<String, Object> details = null;
            if (request.reason() != null && !request.reason().isBlank()) {
                details = Map.of("reason", request.reason().trim());
            }

            ticketActivityRepository.save(new TicketActivity(
                    tenantId,
                    ticket.getId(),
                    principal.getUserId(),
                    TicketActivityType.PRIORITY_CHANGED,
                    previousPriority.name(),
                    targetPriority.name(),
                    details
            ));
        }

        return toSingleResponse(ticket, tenantId);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT')")
    public TicketResponse updateStatus(UUID ticketId, UpdateTicketStatusRequest request) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();

        Ticket ticket = ticketRepository.findByIdAndTenantIdForUpdate(ticketId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException(TICKET_NOT_FOUND_MESSAGE));

        enforceAgentAssignedToTicket(principal, ticket, "Agents may only update status on tickets assigned to them.");

        TicketStatus currentStatus = ticket.getStatus();
        TicketStatus targetStatus = request.status();

        workflowPolicy.validateTransition(currentStatus, targetStatus);

        if (targetStatus == TicketStatus.ASSIGNED && ticket.getCurrentAssigneeUserId() == null) {
            throw new InvalidTicketTransitionException(
                    "Cannot transition ticket to ASSIGNED without an assigned agent. Use the assign endpoint."
            );
        }

        Instant now = Instant.now();
        ticket.setStatus(targetStatus);
        if (targetStatus == TicketStatus.RESOLVED) {
            ticket.setResolvedAt(now);
        } else if (targetStatus == TicketStatus.CLOSED) {
            ticket.setClosedAt(now);
        }

        ticketRepository.saveAndFlush(ticket);

        Map<String, Object> details = null;
        if (request.comment() != null && !request.comment().isBlank()) {
            details = Map.of("comment", request.comment().trim());
        }

        ticketActivityRepository.save(new TicketActivity(
                tenantId,
                ticket.getId(),
                principal.getUserId(),
                TicketActivityType.STATUS_CHANGED,
                currentStatus.name(),
                targetStatus.name(),
                details
        ));

        return toSingleResponse(ticket, tenantId);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('TENANT_ADMIN', 'AGENT', 'REQUESTER')")
    public List<TicketActivityResponse> listActivities(UUID ticketId) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();

        // Verifies both tenant ownership (404 on cross-tenant) and role visibility (403 on unauthorized same-tenant)
        loadAuthorizedTicketForRead(ticketId, principal);

        List<TicketActivity> activities = ticketActivityRepository
                .findChronologicalByTenantIdAndTicketId(tenantId, ticketId);

        Set<UUID> actorIds = new HashSet<>();
        for (TicketActivity activity : activities) {
            actorIds.add(activity.getActorUserId());
        }

        Map<UUID, UserSummaryResponse> actorSummaries = loadUserSummariesByIds(tenantId, actorIds);
        return activities.stream()
                .map(activity -> TicketActivityResponse.from(activity, actorSummaries.get(activity.getActorUserId())))
                .toList();
    }

    private Ticket loadAuthorizedTicketForRead(UUID ticketId, TenantUserPrincipal principal) {
        UUID tenantId = principal.getTenantId();

        // Always scope by authenticated tenantId first; inaccessible cross-tenant IDs return non-disclosing 404
        Ticket ticket = ticketRepository.findByIdAndTenantId(ticketId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException(TICKET_NOT_FOUND_MESSAGE));

        switch (principal.getRole()) {
            case TENANT_ADMIN -> {
                return ticket;
            }
            case AGENT -> {
                boolean isAssigned = principal.getUserId().equals(ticket.getCurrentAssigneeUserId());
                boolean isCreator = principal.getUserId().equals(ticket.getCreatedByUserId());
                if (!isAssigned && !isCreator) {
                    throw new AccessDeniedException("You are not authorized to view this ticket.");
                }
                return ticket;
            }
            case REQUESTER -> {
                return ticketRepository
                        .findByIdAndTenantIdAndRequesterId(ticketId, tenantId, principal.getUserId())
                        .orElseThrow(() -> new AccessDeniedException("Requesters may only view their own tickets."));
            }
        }
        throw new AccessDeniedException("Unsupported role.");
    }

    private void enforceAgentAssignedToTicket(TenantUserPrincipal principal, Ticket ticket, String message) {
        if (principal.isAgent() && !principal.getUserId().equals(ticket.getCurrentAssigneeUserId())) {
            throw new AccessDeniedException(message);
        }
    }

    private TenantMembership validateAssignableTenantMember(UUID tenantId, UUID assigneeUserId) {
        TenantMembership membership = membershipRepository
                .findDetailedByTenantIdAndUserId(tenantId, assigneeUserId)
                .orElseThrow(() -> new BadRequestException(INVALID_ASSIGNEE_MESSAGE));

        RoleCode assigneeRole = membership.getRole().getCode();
        boolean eligibleRole = assigneeRole == RoleCode.AGENT || assigneeRole == RoleCode.TENANT_ADMIN;

        if (!membership.getUser().isActive()
                || membership.getStatus() != MembershipStatus.ACTIVE
                || !eligibleRole) {
            throw new BadRequestException(INVALID_ASSIGNEE_MESSAGE);
        }
        return membership;
    }

    private Pageable buildSafePageable(int page, int size, String sortBy, String sortDir) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        String safeSortBy = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy)) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortBy));
    }

    private TicketResponse toSingleResponse(Ticket ticket, UUID tenantId) {
        Set<UUID> userIds = new HashSet<>();
        userIds.add(ticket.getCreatedByUserId());
        if (ticket.getCurrentAssigneeUserId() != null) {
            userIds.add(ticket.getCurrentAssigneeUserId());
        }
        Map<UUID, UserSummaryResponse> summaries = loadUserSummariesByIds(tenantId, userIds);
        return TicketResponse.from(
                ticket,
                summaries.get(ticket.getCreatedByUserId()),
                ticket.getCurrentAssigneeUserId() != null ? summaries.get(ticket.getCurrentAssigneeUserId()) : null
        );
    }

    private Map<UUID, UserSummaryResponse> loadUserSummaries(UUID tenantId, List<Ticket> tickets) {
        Set<UUID> userIds = new HashSet<>();
        for (Ticket ticket : tickets) {
            userIds.add(ticket.getCreatedByUserId());
            if (ticket.getCurrentAssigneeUserId() != null) {
                userIds.add(ticket.getCurrentAssigneeUserId());
            }
        }
        return loadUserSummariesByIds(tenantId, userIds);
    }

    private Map<UUID, UserSummaryResponse> loadUserSummariesByIds(UUID tenantId, Set<UUID> userIds) {
        if (userIds.isEmpty()) {
            return Map.of();
        }
        List<TenantMembership> memberships = membershipRepository.findAllByTenantIdAndUserIdIn(tenantId, userIds);
        Map<UUID, UserSummaryResponse> summaries = new HashMap<>(memberships.size());
        for (TenantMembership membership : memberships) {
            summaries.put(membership.getUser().getId(), UserSummaryResponse.from(membership));
        }
        return summaries;
    }
}
