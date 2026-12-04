package com.mws.api.config;

import com.mws.api.tenant.Role;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.RoleRepository;
import com.mws.api.tenant.Tenant;
import com.mws.api.tenant.TenantMembership;
import com.mws.api.tenant.TenantMembershipRepository;
import com.mws.api.tenant.TenantRepository;
import com.mws.api.tenant.TenantSequenceService;
import com.mws.api.tenant.User;
import com.mws.api.tenant.UserRepository;
import com.mws.api.ticket.Ticket;
import com.mws.api.ticket.TicketActivity;
import com.mws.api.ticket.TicketActivityRepository;
import com.mws.api.ticket.TicketActivityType;
import com.mws.api.ticket.TicketAssignment;
import com.mws.api.ticket.TicketAssignmentRepository;
import com.mws.api.ticket.TicketPriority;
import com.mws.api.ticket.TicketRepository;
import com.mws.api.ticket.TicketStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

/**
 * Idempotent development-only seed data loader.
 * Strictly active only under the "dev" Spring profile with mws.seed.enabled=true.
 * Never logs passwords, hashes, or signing secrets.
 */
@Component
@Profile("dev")
@ConditionalOnProperty(name = "mws.seed.enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final TenantMembershipRepository membershipRepository;
    private final TenantSequenceService tenantSequenceService;
    private final TicketRepository ticketRepository;
    private final TicketAssignmentRepository ticketAssignmentRepository;
    private final TicketActivityRepository ticketActivityRepository;
    private final PasswordEncoder passwordEncoder;
    private final String demoPassword;

    public DevDataSeeder(
            TenantRepository tenantRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            TenantMembershipRepository membershipRepository,
            TenantSequenceService tenantSequenceService,
            TicketRepository ticketRepository,
            TicketAssignmentRepository ticketAssignmentRepository,
            TicketActivityRepository ticketActivityRepository,
            PasswordEncoder passwordEncoder,
            @Value("${mws.seed.demo-password:}") String demoPassword
    ) {
        this.tenantRepository = tenantRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.membershipRepository = membershipRepository;
        this.tenantSequenceService = tenantSequenceService;
        this.ticketRepository = ticketRepository;
        this.ticketAssignmentRepository = ticketAssignmentRepository;
        this.ticketActivityRepository = ticketActivityRepository;
        this.passwordEncoder = passwordEncoder;
        this.demoPassword = demoPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (demoPassword == null || demoPassword.isBlank()) {
            log.warn("DevDataSeeder skipped: MWS_DEV_DEMO_PASSWORD is not set in local dev environment.");
            return;
        }

        Role adminRole = requireRole(RoleCode.TENANT_ADMIN);
        Role agentRole = requireRole(RoleCode.AGENT);
        Role requesterRole = requireRole(RoleCode.REQUESTER);

        String bcryptHash = passwordEncoder.encode(demoPassword);

        seedTenantWorkspace(
                "acme",
                "Acme Corporation",
                "admin@acme.mws.local", "Alice Morgan",
                "agent@acme.mws.local", "Arthur Chen",
                "requester@acme.mws.local", "Amy Patel",
                adminRole, agentRole, requesterRole,
                bcryptHash,
                true
        );

        seedTenantWorkspace(
                "globex",
                "Globex Solutions",
                "admin@globex.mws.local", "Grace Novak",
                "agent@globex.mws.local", "Gabriel Ortiz",
                "requester@globex.mws.local", "Gina Brooks",
                adminRole, agentRole, requesterRole,
                bcryptHash,
                false
        );

        log.info("DevDataSeeder completed idempotent verification for tenants [acme, globex].");
    }

    private void seedTenantWorkspace(
            String slug,
            String name,
            String adminEmail, String adminName,
            String agentEmail, String agentName,
            String requesterEmail, String requesterName,
            Role adminRole,
            Role agentRole,
            Role requesterRole,
            String bcryptHash,
            boolean isAcme
    ) {
        Tenant tenant = tenantRepository.findBySlug(slug)
                .orElseGet(() -> tenantRepository.saveAndFlush(new Tenant(slug, name)));

        User admin = ensureUserWithMembership(tenant, adminEmail, adminName, adminRole, bcryptHash);
        User agent = ensureUserWithMembership(tenant, agentEmail, agentName, agentRole, bcryptHash);
        User requester = ensureUserWithMembership(tenant, requesterEmail, requesterName, requesterRole, bcryptHash);

        if (ticketRepository.countByTenantId(tenant.getId()) > 0) {
            return;
        }

        if (isAcme) {
            createSampleTicket(tenant, requester, null, null,
                    "Corporate VPN disconnects after 15 minutes",
                    "Users on the finance subnet experience repeated VPN drops when switching access points.",
                    TicketPriority.HIGH, TicketStatus.OPEN);

            createSampleTicket(tenant, requester, admin, agent,
                    "SSO callback error on staging portal",
                    "SAML assertion consumer URL returns HTTP 400 for newly provisioned Acme accounts.",
                    TicketPriority.MEDIUM, TicketStatus.ASSIGNED);

            createSampleTicket(tenant, requester, admin, agent,
                    "Production billing export job stalled",
                    "Nightly invoice export worker exceeded SLA window and requires immediate triage.",
                    TicketPriority.URGENT, TicketStatus.IN_PROGRESS);
        } else {
            createSampleTicket(tenant, requester, null, null,
                    "Onboarding checklist missing hardware request step",
                    "New hires in Globex Europe cannot select laptop docking stations during intake.",
                    TicketPriority.LOW, TicketStatus.OPEN);

            createSampleTicket(tenant, requester, admin, agent,
                    "Warehouse scanner sync latency",
                    "Barcode handheld terminals take over 30 seconds to confirm inventory updates.",
                    TicketPriority.HIGH, TicketStatus.ASSIGNED);

            createSampleTicket(tenant, requester, admin, agent,
                    "Email digest delivery delayed for EU region",
                    "Scheduled morning status summaries arrived 45 minutes late after relay upgrade.",
                    TicketPriority.MEDIUM, TicketStatus.RESOLVED);
        }
    }

    private User ensureUserWithMembership(Tenant tenant, String email, String fullName, Role role, String bcryptHash) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> userRepository.saveAndFlush(new User(email, fullName, bcryptHash)));

        if (membershipRepository.findDetailedByTenantIdAndUserId(tenant.getId(), user.getId()).isEmpty()) {
            membershipRepository.saveAndFlush(new TenantMembership(tenant, user, role));
        }
        return user;
    }

    private void createSampleTicket(
            Tenant tenant,
            User requester,
            User assigner,
            User assignee,
            String title,
            String description,
            TicketPriority priority,
            TicketStatus targetStatus
    ) {
        long ticketNumber = tenantSequenceService.allocateNextTicketNumber(tenant.getId());
        Ticket ticket = ticketRepository.saveAndFlush(new Ticket(
                tenant.getId(),
                ticketNumber,
                title,
                description,
                priority,
                requester.getId()
        ));

        ticketActivityRepository.save(new TicketActivity(
                tenant.getId(),
                ticket.getId(),
                requester.getId(),
                TicketActivityType.TICKET_CREATED,
                null,
                TicketStatus.OPEN.name(),
                Map.of("ticketNumber", ticketNumber, "priority", priority.name())
        ));

        if (assignee != null && assigner != null) {
            ticketAssignmentRepository.saveAndFlush(new TicketAssignment(
                    tenant.getId(),
                    ticket.getId(),
                    assignee.getId(),
                    assigner.getId(),
                    "Initial development seed assignment"
            ));

            ticket.setCurrentAssigneeUserId(assignee.getId());
            ticket.setStatus(TicketStatus.ASSIGNED);
            ticketRepository.saveAndFlush(ticket);

            ticketActivityRepository.save(new TicketActivity(
                    tenant.getId(),
                    ticket.getId(),
                    assigner.getId(),
                    TicketActivityType.TICKET_ASSIGNED,
                    null,
                    assignee.getId().toString(),
                    Map.of("assigneeEmail", assignee.getEmail(), "assigneeName", assignee.getFullName())
            ));

            ticketActivityRepository.save(new TicketActivity(
                    tenant.getId(),
                    ticket.getId(),
                    assigner.getId(),
                    TicketActivityType.STATUS_CHANGED,
                    TicketStatus.OPEN.name(),
                    TicketStatus.ASSIGNED.name(),
                    Map.of("reason", "Ticket assigned to agent")
            ));

            if (targetStatus == TicketStatus.IN_PROGRESS || targetStatus == TicketStatus.RESOLVED) {
                ticket.setStatus(TicketStatus.IN_PROGRESS);
                ticketRepository.saveAndFlush(ticket);

                ticketActivityRepository.save(new TicketActivity(
                        tenant.getId(),
                        ticket.getId(),
                        assignee.getId(),
                        TicketActivityType.STATUS_CHANGED,
                        TicketStatus.ASSIGNED.name(),
                        TicketStatus.IN_PROGRESS.name(),
                        Map.of("comment", "Investigation started")
                ));
            }

            if (targetStatus == TicketStatus.RESOLVED) {
                ticket.setStatus(TicketStatus.RESOLVED);
                ticket.setResolvedAt(Instant.now());
                ticketRepository.saveAndFlush(ticket);

                ticketActivityRepository.save(new TicketActivity(
                        tenant.getId(),
                        ticket.getId(),
                        assignee.getId(),
                        TicketActivityType.STATUS_CHANGED,
                        TicketStatus.IN_PROGRESS.name(),
                        TicketStatus.RESOLVED.name(),
                        Map.of("comment", "Issue resolved and verified")
                ));
            }
        }
    }

    private Role requireRole(RoleCode roleCode) {
        return roleRepository.findByCode(roleCode)
                .orElseThrow(() -> new IllegalStateException("Required platform role missing: " + roleCode));
    }
}
