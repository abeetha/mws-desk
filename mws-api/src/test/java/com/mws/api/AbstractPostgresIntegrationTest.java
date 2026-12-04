package com.mws.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mws.api.security.JwtTokenService;
import com.mws.api.security.RevokedTokenRepository;
import com.mws.api.tenant.MembershipStatus;
import com.mws.api.tenant.Role;
import com.mws.api.tenant.RoleCode;
import com.mws.api.tenant.RoleRepository;
import com.mws.api.tenant.Tenant;
import com.mws.api.tenant.TenantMembership;
import com.mws.api.tenant.TenantMembershipRepository;
import com.mws.api.tenant.TenantRepository;
import com.mws.api.tenant.User;
import com.mws.api.tenant.UserRepository;
import com.mws.api.ticket.TicketActivityRepository;
import com.mws.api.ticket.TicketAssignmentRepository;
import com.mws.api.ticket.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public abstract class AbstractPostgresIntegrationTest {

    protected static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("mws_it_db")
            .withUsername("mws_it_user")
            .withPassword("mws_it_pass");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void registerDatasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    protected TestRestTemplate restTemplate;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    @Autowired
    protected JwtTokenService jwtTokenService;

    @Autowired
    protected TenantRepository tenantRepository;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected RoleRepository roleRepository;

    @Autowired
    protected TenantMembershipRepository membershipRepository;

    @Autowired
    protected TicketRepository ticketRepository;

    @Autowired
    protected TicketAssignmentRepository ticketAssignmentRepository;

    @Autowired
    protected TicketActivityRepository ticketActivityRepository;

    @Autowired
    protected RevokedTokenRepository revokedTokenRepository;

    protected TenantFixture acme;
    protected TenantFixture globex;

    protected static final String TEST_PASSWORD = "StrongTestPassword!2026";

    @BeforeEach
    void resetDatabaseAndSeedTwoTenants() {
        // Ensure TestRestTemplate supports HTTP PATCH via JDK HttpClient
        restTemplate.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());

        jdbcTemplate.execute("""
                TRUNCATE TABLE
                    ticket_activities,
                    ticket_assignments,
                    tickets,
                    revoked_tokens,
                    tenant_memberships,
                    users,
                    tenants
                RESTART IDENTITY CASCADE
                """);

        acme = createTenantFixture("acme", "Acme Corporation");
        globex = createTenantFixture("globex", "Globex Solutions");
    }

    protected TenantFixture createTenantFixture(String slug, String name) {
        Tenant tenant = tenantRepository.saveAndFlush(new Tenant(slug, name));
        Role adminRole = roleRepository.findByCode(RoleCode.TENANT_ADMIN).orElseThrow();
        Role agentRole = roleRepository.findByCode(RoleCode.AGENT).orElseThrow();
        Role requesterRole = roleRepository.findByCode(RoleCode.REQUESTER).orElseThrow();

        String hash = passwordEncoder.encode(TEST_PASSWORD);

        User admin = userRepository.saveAndFlush(new User("admin@" + slug + ".test", name + " Admin", hash));
        User agent1 = userRepository.saveAndFlush(new User("agent1@" + slug + ".test", name + " Agent 1", hash));
        User agent2 = userRepository.saveAndFlush(new User("agent2@" + slug + ".test", name + " Agent 2", hash));
        User requester1 = userRepository.saveAndFlush(new User("requester1@" + slug + ".test", name + " Requester 1", hash));
        User requester2 = userRepository.saveAndFlush(new User("requester2@" + slug + ".test", name + " Requester 2", hash));
        User inactiveUser = new User("inactive@" + slug + ".test", name + " Inactive", hash);
        inactiveUser.setActive(false);
        inactiveUser = userRepository.saveAndFlush(inactiveUser);

        TenantMembership adminM = membershipRepository.saveAndFlush(new TenantMembership(tenant, admin, adminRole));
        TenantMembership agent1M = membershipRepository.saveAndFlush(new TenantMembership(tenant, agent1, agentRole));
        TenantMembership agent2M = membershipRepository.saveAndFlush(new TenantMembership(tenant, agent2, agentRole));
        TenantMembership requester1M = membershipRepository.saveAndFlush(new TenantMembership(tenant, requester1, requesterRole));
        TenantMembership requester2M = membershipRepository.saveAndFlush(new TenantMembership(tenant, requester2, requesterRole));
        TenantMembership inactiveM = membershipRepository.saveAndFlush(new TenantMembership(tenant, inactiveUser, requesterRole));

        User suspendedMemberUser = userRepository.saveAndFlush(new User("suspended@" + slug + ".test", name + " Suspended", hash));
        TenantMembership suspendedM = new TenantMembership(tenant, suspendedMemberUser, agentRole);
        suspendedM.setStatus(MembershipStatus.SUSPENDED);
        suspendedM = membershipRepository.saveAndFlush(suspendedM);

        return new TenantFixture(
                tenant,
                admin, adminM,
                agent1, agent1M,
                agent2, agent2M,
                requester1, requester1M,
                requester2, requester2M,
                inactiveUser, inactiveM,
                suspendedMemberUser, suspendedM
        );
    }

    protected String loginAndGetToken(String email, String password) {
        ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                "/api/v1/auth/login",
                Map.of("email", email, "password", password),
                JsonNode.class
        );
        assertThat(response.getStatusCode().value()).isEqualTo(200);
        assertThat(response.getBody()).isNotNull();
        return response.getBody().get("accessToken").asText();
    }

    protected HttpHeaders bearerHeaders(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }
        return headers;
    }

    protected ResponseEntity<JsonNode> exchangeJson(
            HttpMethod method,
            String url,
            String token,
            Object body
    ) {
        return restTemplate.exchange(url, method, new HttpEntity<>(body, bearerHeaders(token)), JsonNode.class);
    }

    protected UUID createTicketViaApi(String token, String title, String description, String priority) {
        ResponseEntity<JsonNode> response = exchangeJson(
                HttpMethod.POST,
                "/api/v1/tickets",
                token,
                Map.of("title", title, "description", description, "priority", priority)
        );
        assertThat(response.getStatusCode().value()).isEqualTo(201);
        assertThat(response.getBody()).isNotNull();
        return UUID.fromString(response.getBody().get("id").asText());
    }

    protected record TenantFixture(
            Tenant tenant,
            User admin, TenantMembership adminMembership,
            User agent1, TenantMembership agent1Membership,
            User agent2, TenantMembership agent2Membership,
            User requester1, TenantMembership requester1Membership,
            User requester2, TenantMembership requester2Membership,
            User inactiveUser, TenantMembership inactiveMembership,
            User suspendedMemberUser, TenantMembership suspendedMembership
    ) {
    }
}
