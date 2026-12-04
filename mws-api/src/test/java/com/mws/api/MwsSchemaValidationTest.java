package com.mws.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Testcontainers
class MwsSchemaValidationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void flywayMigrationAndHibernateValidationSucceedWithAllSevenTablesAndRoles() {
        List<String> tables = jdbcTemplate.queryForList(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_type = 'BASE TABLE'
                """,
                String.class
        );

        assertThat(tables).contains(
                "tenants",
                "users",
                "roles",
                "tenant_memberships",
                "tickets",
                "ticket_assignments",
                "ticket_activities"
        );

        List<String> roleCodes = jdbcTemplate.queryForList("SELECT code FROM roles ORDER BY code", String.class);
        assertThat(roleCodes).containsExactly("AGENT", "REQUESTER", "TENANT_ADMIN");
    }

    @Test
    void compositeForeignKeysAndPartialUniqueIndexEnforceTenantIntegrityInPostgres() {
        UUID tenantA = UUID.randomUUID();
        UUID tenantB = UUID.randomUUID();
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();
        UUID agentRoleId = jdbcTemplate.queryForObject(
                "SELECT id FROM roles WHERE code = 'AGENT'", UUID.class);

        jdbcTemplate.update("INSERT INTO tenants (id, slug, name) VALUES (?, 'tenant-a', 'Tenant A')", tenantA);
        jdbcTemplate.update("INSERT INTO tenants (id, slug, name) VALUES (?, 'tenant-b', 'Tenant B')", tenantB);

        jdbcTemplate.update(
                "INSERT INTO users (id, email, full_name, password_hash) VALUES (?, 'a@tenanta.test', 'Alice A', 'hash')",
                userA);
        jdbcTemplate.update(
                "INSERT INTO users (id, email, full_name, password_hash) VALUES (?, 'b@tenantb.test', 'Bob B', 'hash')",
                userB);

        jdbcTemplate.update(
                "INSERT INTO tenant_memberships (tenant_id, user_id, role_id) VALUES (?, ?, ?)",
                tenantA, userA, agentRoleId);
        jdbcTemplate.update(
                "INSERT INTO tenant_memberships (tenant_id, user_id, role_id) VALUES (?, ?, ?)",
                tenantB, userB, agentRoleId);

        UUID ticketA = UUID.randomUUID();
        jdbcTemplate.update(
                """
                INSERT INTO tickets (id, tenant_id, ticket_number, title, description, created_by_user_id)
                VALUES (?, ?, 1, 'VPN outage', 'Cannot connect to corporate VPN', ?)
                """,
                ticketA, tenantA, userA
        );

        // 1. Cross-tenant ticket assignee blocked by composite FK (tenant_id, current_assignee_user_id)
        assertThatThrownBy(() -> jdbcTemplate.update(
                "UPDATE tickets SET current_assignee_user_id = ? WHERE id = ?",
                userB, ticketA
        )).isInstanceOf(DataIntegrityViolationException.class);

        // 2. Cross-tenant ticket_assignments row blocked by composite FK
        assertThatThrownBy(() -> jdbcTemplate.update(
                """
                INSERT INTO ticket_assignments (tenant_id, ticket_id, assignee_user_id, assigned_by_user_id)
                VALUES (?, ?, ?, ?)
                """,
                tenantA, ticketA, userB, userA
        )).isInstanceOf(DataIntegrityViolationException.class);

        // 3. Cross-tenant ticket_activities actor blocked by composite FK
        assertThatThrownBy(() -> jdbcTemplate.update(
                """
                INSERT INTO ticket_activities (tenant_id, ticket_id, actor_user_id, action_type, to_value)
                VALUES (?, ?, ?, 'TICKET_CREATED', 'OPEN')
                """,
                tenantA, ticketA, userB
        )).isInstanceOf(DataIntegrityViolationException.class);

        // 4. At most one active assignment per ticket enforced by partial unique index
        jdbcTemplate.update(
                """
                INSERT INTO ticket_assignments (tenant_id, ticket_id, assignee_user_id, assigned_by_user_id, is_active)
                VALUES (?, ?, ?, ?, TRUE)
                """,
                tenantA, ticketA, userA, userA
        );
        assertThatThrownBy(() -> jdbcTemplate.update(
                """
                INSERT INTO ticket_assignments (tenant_id, ticket_id, assignee_user_id, assigned_by_user_id, is_active)
                VALUES (?, ?, ?, ?, TRUE)
                """,
                tenantA, ticketA, userA, userA
        )).isInstanceOf(DataIntegrityViolationException.class);
    }
}
