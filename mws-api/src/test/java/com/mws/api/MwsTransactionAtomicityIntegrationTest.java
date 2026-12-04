package com.mws.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.mws.api.ticket.TicketActivity;
import com.mws.api.ticket.TicketActivityRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;

class MwsTransactionAtomicityIntegrationTest extends AbstractPostgresIntegrationTest {

    @MockitoSpyBean
    private TicketActivityRepository ticketActivityRepositorySpy;

    @Test
    void ticketAndAssignmentChangesRollBackAtomicallyWhenActivityPersistenceFails() {
        String adminToken = loginAndGetToken(acme.admin().getEmail(), TEST_PASSWORD);
        UUID ticketId = createTicketViaApi(adminToken, "Atomicity test", "Ensure transactional rollback", "MEDIUM");

        // Force activity persistence failure during assignment
        doThrow(new RuntimeException("Simulated activity write failure"))
                .when(ticketActivityRepositorySpy).save(any(TicketActivity.class));

        try {
            ResponseEntity<JsonNode> assignRes = exchangeJson(
                    HttpMethod.POST,
                    "/api/v1/tickets/" + ticketId + "/assign",
                    adminToken,
                    Map.of("assigneeUserId", acme.agent1().getId())
            );
            assertThat(assignRes.getStatusCode().value()).isEqualTo(500);
        } finally {
            reset(ticketActivityRepositorySpy);
        }

        // Verify PostgreSQL rolled back BOTH ticket status/assignee AND ticket_assignments row
        Map<String, Object> ticketRow = jdbcTemplate.queryForMap(
                "SELECT status, current_assignee_user_id FROM tickets WHERE id = ?", ticketId);
        assertThat(ticketRow.get("status")).isEqualTo("OPEN");
        assertThat(ticketRow.get("current_assignee_user_id")).isNull();

        Integer assignmentRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_assignments WHERE ticket_id = ?", Integer.class, ticketId);
        assertThat(assignmentRows).isZero();

        Integer activityRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM ticket_activities WHERE ticket_id = ?", Integer.class, ticketId);
        assertThat(activityRows).isEqualTo(1); // Only initial TICKET_CREATED remains
    }
}
