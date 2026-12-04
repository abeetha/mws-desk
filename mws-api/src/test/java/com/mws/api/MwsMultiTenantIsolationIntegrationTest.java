package com.mws.api;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class MwsMultiTenantIsolationIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void tenantsOnlyListTheirOwnTicketsAndReceiveNonDisclosing404ForCrossTenantIds() {
        String acmeAdminToken = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        String acmeRequesterToken = loginAndGetToken(acme.requester1().getEmail(), TEST_PASSWORD);
        String globexAdminToken = loginAndGetToken(globex.admin().getEmail(), TEST_PASSWORD);
        String globexRequesterToken = loginAndGetToken(globex.requester1().getEmail(), TEST_PASSWORD);

        UUID acmeTicket1 = createTicketViaApi(acmeRequesterToken, "Acme ERP issue", "Acme billing cannot open", "HIGH");
        UUID acmeTicket2 = createTicketViaApi(acmeAdminToken, "Acme firewall rule", "Allow outbound webhook", "MEDIUM");
        UUID globexTicket1 = createTicketViaApi(globexRequesterToken, "Globex EDI outage", "Partner feed stalled", "URGENT");

        // Acme admin lists ONLY Acme tickets
        ResponseEntity<JsonNode> acmeList = exchangeJson(HttpMethod.GET, "/api/v1/tickets", acmeAdminToken, null);
        assertThat(acmeList.getStatusCode().value()).isEqualTo(200);
        List<String> acmeIds = extractIds(acmeList.getBody());
        assertThat(acmeIds).containsExactlyInAnyOrder(acmeTicket1.toString(), acmeTicket2.toString());
        assertThat(acmeIds).doesNotContain(globexTicket1.toString());

        // Globex admin lists ONLY Globex tickets
        ResponseEntity<JsonNode> globexList = exchangeJson(HttpMethod.GET, "/api/v1/tickets", globexAdminToken, null);
        assertThat(globexList.getStatusCode().value()).isEqualTo(200);
        List<String> globexIds = extractIds(globexList.getBody());
        assertThat(globexIds).containsExactly(globexTicket1.toString());
        assertThat(globexIds).doesNotContain(acmeTicket1.toString(), acmeTicket2.toString());

        // Acme cannot retrieve Globex ticket ID or activities (non-disclosing 404)
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + globexTicket1, acmeAdminToken, null)
                .getStatusCode().value()).isEqualTo(404);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + globexTicket1 + "/activities", acmeAdminToken, null)
                .getStatusCode().value()).isEqualTo(404);

        // Globex cannot retrieve Acme ticket ID or activities (non-disclosing 404)
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + acmeTicket1, globexAdminToken, null)
                .getStatusCode().value()).isEqualTo(404);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + acmeTicket1 + "/activities", globexAdminToken, null)
                .getStatusCode().value()).isEqualTo(404);

        // Dashboard metrics are strictly tenant-isolated
        ResponseEntity<JsonNode> acmeMetrics = exchangeJson(
                HttpMethod.GET, "/api/v1/dashboard/metrics", acmeAdminToken, null);
        assertThat(acmeMetrics.getStatusCode().value()).isEqualTo(200);
        assertThat(acmeMetrics.getBody().get("totalTickets").asLong()).isEqualTo(2L);
        assertThat(acmeMetrics.getBody().get("tenantSlug").asText()).isEqualTo("acme");

        ResponseEntity<JsonNode> globexMetrics = exchangeJson(
                HttpMethod.GET, "/api/v1/dashboard/metrics", globexAdminToken, null);
        assertThat(globexMetrics.getStatusCode().value()).isEqualTo(200);
        assertThat(globexMetrics.getBody().get("totalTickets").asLong()).isEqualTo(1L);
        assertThat(globexMetrics.getBody().get("tenantSlug").asText()).isEqualTo("globex");
    }

    @Test
    void crossTenantMutationsAndAssignmentsAreRejectedAndDatabaseStateRemainsUnchanged() {
        String acmeAdminToken = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        String globexAdminToken = loginAndGetToken(globex.admin().getEmail(), TEST_PASSWORD);

        UUID acmeTicketId = createTicketViaApi(acmeAdminToken, "Acme payroll error", "Tax calculation mismatch", "LOW");
        UUID globexTicketId = createTicketViaApi(globexAdminToken, "Globex SSO error", "Token callback 500", "MEDIUM");

        // Acme cannot update Globex ticket priority or status -> 404
        ResponseEntity<JsonNode> acmePatchGlobexPriority = exchangeJson(
                HttpMethod.PATCH,
                "/api/v1/tickets/" + globexTicketId + "/priority",
                acmeAdminToken,
                Map.of("priority", "URGENT")
        );
        assertThat(acmePatchGlobexPriority.getStatusCode().value()).isEqualTo(404);

        ResponseEntity<JsonNode> acmePatchGlobexStatus = exchangeJson(
                HttpMethod.PATCH,
                "/api/v1/tickets/" + globexTicketId + "/status",
                acmeAdminToken,
                Map.of("status", "ASSIGNED")
        );
        assertThat(acmePatchGlobexStatus.getStatusCode().value()).isEqualTo(404);

        // Globex cannot assign agents to Acme tickets -> 404
        ResponseEntity<JsonNode> globexAssignAcmeTicket = exchangeJson(
                HttpMethod.POST,
                "/api/v1/tickets/" + acmeTicketId + "/assign",
                globexAdminToken,
                Map.of("assigneeUserId", globex.agent1().getId())
        );
        assertThat(globexAssignAcmeTicket.getStatusCode().value()).isEqualTo(404);

        // Acme admin CANNOT assign a Globex agent to an Acme ticket -> 400
        ResponseEntity<JsonNode> crossTenantAgentAssign = exchangeJson(
                HttpMethod.POST,
                "/api/v1/tickets/" + acmeTicketId + "/assign",
                acmeAdminToken,
                Map.of("assigneeUserId", globex.agent1().getId())
        );
        assertThat(crossTenantAgentAssign.getStatusCode().value()).isEqualTo(400);

        // Verify persisted PostgreSQL state was NOT modified by any cross-tenant attempt
        Map<String, Object> acmeRow = jdbcTemplate.queryForMap(
                "SELECT status, priority, current_assignee_user_id FROM tickets WHERE id = ?", acmeTicketId);
        assertThat(acmeRow.get("status")).isEqualTo("OPEN");
        assertThat(acmeRow.get("priority")).isEqualTo("LOW");
        assertThat(acmeRow.get("current_assignee_user_id")).isNull();

        Map<String, Object> globexRow = jdbcTemplate.queryForMap(
                "SELECT status, priority, current_assignee_user_id FROM tickets WHERE id = ?", globexTicketId);
        assertThat(globexRow.get("status")).isEqualTo("OPEN");
        assertThat(globexRow.get("priority")).isEqualTo("MEDIUM");
        assertThat(globexRow.get("current_assignee_user_id")).isNull();

        Integer assignmentCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_assignments WHERE ticket_id IN (?, ?)",
                Integer.class, acmeTicketId, globexTicketId);
        assertThat(assignmentCount).isZero();
    }

    @Test
    void clientSuppliedTenantIdInHeadersParamsOrBodyCannotBypassServerIdentity() {
        String acmeRequesterToken = loginAndGetToken(acme.requester1().getEmail(), TEST_PASSWORD);
        String globexAdminToken = loginAndGetToken(globex.admin().getEmail(), TEST_PASSWORD);

        UUID globexTicketId = createTicketViaApi(globexAdminToken, "Globex private ticket", "Confidential", "HIGH");

        // Attempt to spoof Globex tenant via header, query param, AND JSON body field while authenticated as Acme
        HttpHeaders spoofedHeaders = bearerHeaders(acmeRequesterToken);
        spoofedHeaders.add("X-Tenant-Id", globex.tenant().getId().toString());
        spoofedHeaders.add("X-Tenant-Slug", "globex");

        Map<String, Object> spoofedBody = Map.of(
                "tenantId", globex.tenant().getId().toString(),
                "title", "Spoofed tenant attempt",
                "description", "Trying to inject a ticket into Globex from Acme session",
                "priority", "HIGH"
        );

        ResponseEntity<JsonNode> createRes = restTemplate.exchange(
                "/api/v1/tickets?tenantId=" + globex.tenant().getId(),
                HttpMethod.POST,
                new HttpEntity<>(spoofedBody, spoofedHeaders),
                JsonNode.class
        );
        assertThat(createRes.getStatusCode().value()).isEqualTo(201);
        UUID createdId = UUID.fromString(createRes.getBody().get("id").asText());
        assertThat(createRes.getBody().get("tenantId").asText()).isEqualTo(acme.tenant().getId().toString());

        // Verify persisted PostgreSQL tenant_id is strictly Acme
        UUID persistedTenantId = jdbcTemplate.queryForObject(
                "SELECT tenant_id FROM tickets WHERE id = ?", UUID.class, createdId);
        assertThat(persistedTenantId).isEqualTo(acme.tenant().getId());

        // Attempting to list Globex tickets via spoofed header + query param still returns ONLY Acme tickets
        ResponseEntity<JsonNode> listRes = restTemplate.exchange(
                "/api/v1/tickets?tenantId=" + globex.tenant().getId(),
                HttpMethod.GET,
                new HttpEntity<>(null, spoofedHeaders),
                JsonNode.class
        );
        assertThat(listRes.getStatusCode().value()).isEqualTo(200);
        List<String> returnedIds = extractIds(listRes.getBody());
        assertThat(returnedIds).containsExactly(createdId.toString());
        assertThat(returnedIds).doesNotContain(globexTicketId.toString());
    }

    @Test
    void enforcesLeastPrivilegeRoleAuthorizationWithinTenant() {
        String adminToken = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        String agent1Token = loginAndGetToken(acme.agent1().getEmail(), TEST_PASSWORD);
        String agent2Token = loginAndGetToken(acme.agent2().getEmail(), TEST_PASSWORD);
        String requester1Token = loginAndGetToken(acme.requester1().getEmail(), TEST_PASSWORD);
        String requester2Token = loginAndGetToken(acme.requester2().getEmail(), TEST_PASSWORD);

        UUID req1Ticket = createTicketViaApi(requester1Token, "Printer jam", "Floor 3 printer error", "LOW");
        UUID req2Ticket = createTicketViaApi(requester2Token, "Laptop battery", "Battery drains fast", "MEDIUM");

        // Requester 1 can view own ticket and its activities, but gets 403 for Requester 2's ticket
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + req1Ticket, requester1Token, null)
                .getStatusCode().value()).isEqualTo(200);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + req1Ticket + "/activities", requester1Token, null)
                .getStatusCode().value()).isEqualTo(200);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + req2Ticket, requester1Token, null)
                .getStatusCode().value()).isEqualTo(403);

        // Requester cannot assign, change priority, change status, or list tenant users
        assertThat(exchangeJson(HttpMethod.POST, "/api/v1/tickets/" + req1Ticket + "/assign", requester1Token,
                Map.of("assigneeUserId", acme.agent1().getId())).getStatusCode().value()).isEqualTo(403);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + req1Ticket + "/priority", requester1Token,
                Map.of("priority", "URGENT")).getStatusCode().value()).isEqualTo(403);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + req1Ticket + "/status", requester1Token,
                Map.of("status", "IN_PROGRESS")).getStatusCode().value()).isEqualTo(403);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/users", requester1Token, null)
                .getStatusCode().value()).isEqualTo(403);

        // Agent cannot assign tickets or manage tenant users
        assertThat(exchangeJson(HttpMethod.POST, "/api/v1/tickets/" + req1Ticket + "/assign", agent1Token,
                Map.of("assigneeUserId", acme.agent1().getId())).getStatusCode().value()).isEqualTo(403);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/users", agent1Token, null)
                .getStatusCode().value()).isEqualTo(403);

        // Admin cannot assign a ticket to a REQUESTER role user -> 400
        assertThat(exchangeJson(HttpMethod.POST, "/api/v1/tickets/" + req1Ticket + "/assign", adminToken,
                Map.of("assigneeUserId", acme.requester2().getId())).getStatusCode().value()).isEqualTo(400);

        // Admin assigns req1Ticket to agent1
        assertThat(exchangeJson(HttpMethod.POST, "/api/v1/tickets/" + req1Ticket + "/assign", adminToken,
                Map.of("assigneeUserId", acme.agent1().getId())).getStatusCode().value()).isEqualTo(200);

        // Agent 1 can view and update assigned ticket; Agent 2 gets 403 on Agent 1's assigned ticket
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + req1Ticket, agent1Token, null)
                .getStatusCode().value()).isEqualTo(200);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + req1Ticket + "/status", agent1Token,
                Map.of("status", "IN_PROGRESS")).getStatusCode().value()).isEqualTo(200);
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + req1Ticket, agent2Token, null)
                .getStatusCode().value()).isEqualTo(403);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + req1Ticket + "/priority", agent2Token,
                Map.of("priority", "URGENT")).getStatusCode().value()).isEqualTo(403);

        // Admin user management is strictly tenant-scoped (cannot suspend Globex user -> 404)
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/users", adminToken, null)
                .getStatusCode().value()).isEqualTo(200);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/users/" + globex.agent1().getId() + "/status", adminToken,
                Map.of("status", "SUSPENDED")).getStatusCode().value()).isEqualTo(404);
    }

    private List<String> extractIds(JsonNode pageBody) {
        List<String> ids = new ArrayList<>();
        for (JsonNode item : pageBody.get("content")) {
            ids.add(item.get("id").asText());
        }
        return ids;
    }
}
