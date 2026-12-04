package com.mws.api;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

class MwsTicketWorkflowAndConcurrencyIntegrationTest extends AbstractPostgresIntegrationTest {

    @Test
    void fullTicketLifecycleEnforcesWorkflowRulesAndPersistsAuditTrailInPostgres() {
        String adminToken = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        String agent1Token = loginAndGetToken(acme.agent1().getEmail(), TEST_PASSWORD);
        String agent2Token = loginAndGetToken(acme.agent2().getEmail(), TEST_PASSWORD);
        String requesterToken = loginAndGetToken(acme.requester1().getEmail(), TEST_PASSWORD);

        // 1. Ticket creation
        ResponseEntity<JsonNode> createRes = exchangeJson(
                HttpMethod.POST,
                "/api/v1/tickets",
                requesterToken,
                Map.of(
                        "title", "Database failover drill",
                        "description", "Replica lag exceeds alert threshold during read traffic spikes",
                        "priority", "MEDIUM"
                )
        );
        assertThat(createRes.getStatusCode().value()).isEqualTo(201);
        UUID ticketId = UUID.fromString(createRes.getBody().get("id").asText());
        assertThat(createRes.getBody().get("ticketNumber").asLong()).isEqualTo(1L);
        assertThat(createRes.getBody().get("status").asText()).isEqualTo("OPEN");

        // 2. Invalid transitions from OPEN rejected (skip to RESOLVED, direct ASSIGNED without assignee)
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", adminToken,
                Map.of("status", "RESOLVED")).getStatusCode().value()).isEqualTo(409);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", adminToken,
                Map.of("status", "ASSIGNED")).getStatusCode().value()).isEqualTo(409);

        // 3. Assign to agent1 -> OPEN transitions to ASSIGNED
        ResponseEntity<JsonNode> assignRes = exchangeJson(
                HttpMethod.POST,
                "/api/v1/tickets/" + ticketId + "/assign",
                adminToken,
                Map.of("assigneeUserId", acme.agent1().getId(), "note", "Primary SRE on call")
        );
        assertThat(assignRes.getStatusCode().value()).isEqualTo(200);
        assertThat(assignRes.getBody().get("status").asText()).isEqualTo("ASSIGNED");
        assertThat(assignRes.getBody().get("currentAssigneeUserId").asText())
                .isEqualTo(acme.agent1().getId().toString());

        // 4. Reassign to agent2 -> previous assignment deactivated, new single active assignment
        ResponseEntity<JsonNode> reassignRes = exchangeJson(
                HttpMethod.POST,
                "/api/v1/tickets/" + ticketId + "/assign",
                adminToken,
                Map.of("assigneeUserId", acme.agent2().getId(), "note", "Shift handover")
        );
        assertThat(reassignRes.getStatusCode().value()).isEqualTo(200);
        assertThat(reassignRes.getBody().get("currentAssigneeUserId").asText())
                .isEqualTo(acme.agent2().getId().toString());

        Integer activeAssignments = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_assignments WHERE ticket_id = ? AND is_active = TRUE",
                Integer.class, ticketId);
        Integer inactiveAssignments = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_assignments WHERE ticket_id = ? AND is_active = FALSE AND unassigned_at IS NOT NULL",
                Integer.class, ticketId);
        assertThat(activeAssignments).isEqualTo(1);
        assertThat(inactiveAssignments).isEqualTo(1);

        // 5. Priority update by assigned agent2
        ResponseEntity<JsonNode> priorityRes = exchangeJson(
                HttpMethod.PATCH,
                "/api/v1/tickets/" + ticketId + "/priority",
                agent2Token,
                Map.of("priority", "URGENT", "reason", "Customer-facing SLA impact")
        );
        assertThat(priorityRes.getStatusCode().value()).isEqualTo(200);
        assertThat(priorityRes.getBody().get("priority").asText()).isEqualTo("URGENT");

        // 6. Valid linear workflow transitions: ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", agent2Token,
                Map.of("status", "IN_PROGRESS", "comment", "Investigating replication slots"))
                .getStatusCode().value()).isEqualTo(200);

        // Invalid skip IN_PROGRESS -> CLOSED rejected
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", agent2Token,
                Map.of("status", "CLOSED")).getStatusCode().value()).isEqualTo(409);

        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", agent2Token,
                Map.of("status", "RESOLVED", "comment", "Tuned WAL sender settings"))
                .getStatusCode().value()).isEqualTo(200);

        // Reopening RESOLVED -> IN_PROGRESS rejected
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", adminToken,
                Map.of("status", "IN_PROGRESS")).getStatusCode().value()).isEqualTo(409);

        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", adminToken,
                Map.of("status", "CLOSED", "comment", "Verified healthy for 24h"))
                .getStatusCode().value()).isEqualTo(200);

        // Reopening CLOSED -> OPEN rejected & priority mutation on CLOSED rejected
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/status", adminToken,
                Map.of("status", "OPEN")).getStatusCode().value()).isEqualTo(409);
        assertThat(exchangeJson(HttpMethod.PATCH, "/api/v1/tickets/" + ticketId + "/priority", adminToken,
                Map.of("priority", "LOW")).getStatusCode().value()).isEqualTo(409);

        // Previous assignee agent1 cannot touch ticket anymore -> 403
        assertThat(exchangeJson(HttpMethod.GET, "/api/v1/tickets/" + ticketId, agent1Token, null)
                .getStatusCode().value()).isEqualTo(403);

        // 7. Verify PostgreSQL timestamps and complete chronological activity trail
        Map<String, Object> dbTicket = jdbcTemplate.queryForMap(
                "SELECT status, priority, resolved_at, closed_at FROM tickets WHERE id = ?", ticketId);
        assertThat(dbTicket.get("status")).isEqualTo("CLOSED");
        assertThat(dbTicket.get("priority")).isEqualTo("URGENT");
        assertThat(dbTicket.get("resolved_at")).isNotNull();
        assertThat(dbTicket.get("closed_at")).isNotNull();

        ResponseEntity<JsonNode> activitiesRes = exchangeJson(
                HttpMethod.GET, "/api/v1/tickets/" + ticketId + "/activities", requesterToken, null);
        assertThat(activitiesRes.getStatusCode().value()).isEqualTo(200);
        List<String> actionTypes = new ArrayList<>();
        for (JsonNode act : activitiesRes.getBody()) {
            assertThat(act.get("actorUserId").asText()).isNotBlank();
            assertThat(act.get("createdAt").asText()).isNotBlank();
            actionTypes.add(act.get("actionType").asText());
        }
        assertThat(actionTypes).containsExactly(
                "TICKET_CREATED",
                "TICKET_ASSIGNED",
                "STATUS_CHANGED",
                "TICKET_REASSIGNED",
                "PRIORITY_CHANGED",
                "STATUS_CHANGED",
                "STATUS_CHANGED",
                "STATUS_CHANGED"
        );
    }

    @Test
    void concurrentAssignmentRequestsNeverCreateMultipleActiveAssignmentsInPostgres() throws Exception {
        String adminToken = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        UUID ticketId = createTicketViaApi(
                adminToken,
                "Concurrent assignment target",
                "Verifying single active assignment invariant under concurrent load",
                "HIGH"
        );

        int concurrentRequests = 10;
        ExecutorService pool = Executors.newFixedThreadPool(concurrentRequests);
        CountDownLatch readyLatch = new CountDownLatch(concurrentRequests);
        CountDownLatch startLatch = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();

        try {
            for (int i = 0; i < concurrentRequests; i++) {
                UUID targetAgentId = (i % 2 == 0) ? acme.agent1().getId() : acme.agent2().getId();
                String note = "Concurrent request #" + i;
                Callable<Integer> task = () -> {
                    readyLatch.countDown();
                    startLatch.await(10, TimeUnit.SECONDS);
                    ResponseEntity<JsonNode> res = exchangeJson(
                            HttpMethod.POST,
                            "/api/v1/tickets/" + ticketId + "/assign",
                            adminToken,
                            Map.of("assigneeUserId", targetAgentId, "note", note)
                    );
                    return res.getStatusCode().value();
                };
                futures.add(pool.submit(task));
            }

            assertThat(readyLatch.await(10, TimeUnit.SECONDS)).isTrue();
            startLatch.countDown();

            int successCount = 0;
            for (Future<Integer> future : futures) {
                int status = future.get(20, TimeUnit.SECONDS);
                assertThat(status).isIn(200, 409);
                if (status == 200) {
                    successCount++;
                }
            }
            assertThat(successCount).isGreaterThanOrEqualTo(1);
        } finally {
            pool.shutdownNow();
        }

        // Strict PostgreSQL verification: EXACTLY ONE active assignment and 100% consistency with tickets table
        Integer activeCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_assignments WHERE tenant_id = ? AND ticket_id = ? AND is_active = TRUE",
                Integer.class,
                acme.tenant().getId(),
                ticketId
        );
        assertThat(activeCount).isEqualTo(1);

        UUID activeAssigneeId = jdbcTemplate.queryForObject(
                "SELECT assignee_user_id FROM ticket_assignments WHERE tenant_id = ? AND ticket_id = ? AND is_active = TRUE",
                UUID.class,
                acme.tenant().getId(),
                ticketId
        );
        Map<String, Object> ticketRow = jdbcTemplate.queryForMap(
                "SELECT status, current_assignee_user_id FROM tickets WHERE id = ?",
                ticketId
        );
        assertThat(ticketRow.get("status")).isEqualTo("ASSIGNED");
        assertThat(ticketRow.get("current_assignee_user_id")).isEqualTo(activeAssigneeId);

        Integer invalidInactiveRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_assignments WHERE ticket_id = ? AND is_active = FALSE AND unassigned_at IS NULL",
                Integer.class,
                ticketId
        );
        assertThat(invalidInactiveRows).isZero();
    }
}
