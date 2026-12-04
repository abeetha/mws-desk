-- =============================================================================
-- MWS Helpdesk & Workflow Management SaaS
-- V1: Initial Multi-Tenant Schema (7 tables + composite tenant FKs + indexes)
-- =============================================================================

-- 1. Tenants (Organizations)
CREATE TABLE tenants (
    id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    slug               VARCHAR(64)  NOT NULL,
    name               VARCHAR(150) NOT NULL,
    status             VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    next_ticket_number BIGINT       NOT NULL DEFAULT 1,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenants_slug UNIQUE (slug),
    CONSTRAINT chk_tenants_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    CONSTRAINT chk_tenants_status CHECK (status IN ('ACTIVE', 'SUSPENDED')),
    CONSTRAINT chk_tenants_next_ticket_number CHECK (next_ticket_number >= 1)
);

-- 2. Users (Global identities, normalized lowercase email)
CREATE TABLE users (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL,
    full_name     VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_email_non_empty CHECK (LENGTH(TRIM(email)) > 3),
    CONSTRAINT chk_users_email_lowercase CHECK (email = LOWER(email))
);

CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));

-- 3. Roles (Immutable platform-defined RBAC role lookup)
CREATE TABLE roles (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(32)  NOT NULL,
    name        VARCHAR(64)  NOT NULL,
    description TEXT         NOT NULL,
    CONSTRAINT uq_roles_code UNIQUE (code),
    CONSTRAINT chk_roles_code CHECK (code IN ('TENANT_ADMIN', 'AGENT', 'REQUESTER'))
);

INSERT INTO roles (id, code, name, description) VALUES
    ('00000000-0000-0000-0000-000000000001', 'TENANT_ADMIN', 'Tenant Administrator', 'Full workspace administration, agent assignment, and ticket workflow control'),
    ('00000000-0000-0000-0000-000000000002', 'AGENT',        'Support Agent',        'Handles tickets, manages assignments, updates priorities and workflow status'),
    ('00000000-0000-0000-0000-000000000003', 'REQUESTER',    'Requester',            'Creates tickets and views tenant ticket progress and activity history');

-- 4. Tenant Memberships (Authorizes a user within a tenant with a specific role)
CREATE TABLE tenant_memberships (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id  UUID        NOT NULL,
    user_id    UUID        NOT NULL,
    role_id    UUID        NOT NULL,
    status     VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenant_memberships_tenant_user UNIQUE (tenant_id, user_id),
    CONSTRAINT fk_tenant_memberships_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT,
    CONSTRAINT fk_tenant_memberships_user   FOREIGN KEY (user_id)   REFERENCES users (id)   ON DELETE RESTRICT,
    CONSTRAINT fk_tenant_memberships_role   FOREIGN KEY (role_id)   REFERENCES roles (id)   ON DELETE RESTRICT,
    CONSTRAINT chk_tenant_memberships_status CHECK (status IN ('ACTIVE', 'SUSPENDED'))
);

CREATE INDEX idx_memberships_user_tenant ON tenant_memberships (user_id, tenant_id);
CREATE INDEX idx_memberships_tenant_role ON tenant_memberships (tenant_id, role_id, status);

-- 5. Tickets (Tenant-owned work items with DB-enforced same-tenant user FKs)
CREATE TABLE tickets (
    id                       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                UUID         NOT NULL,
    ticket_number            BIGINT       NOT NULL,
    title                    VARCHAR(200) NOT NULL,
    description              TEXT         NOT NULL,
    status                   VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    priority                 VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM',
    created_by_user_id       UUID         NOT NULL,
    current_assignee_user_id UUID         NULL,
    version                  BIGINT       NOT NULL DEFAULT 0,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    resolved_at              TIMESTAMPTZ  NULL,
    closed_at                TIMESTAMPTZ  NULL,
    CONSTRAINT uq_tickets_tenant_id     UNIQUE (tenant_id, id),
    CONSTRAINT uq_tickets_tenant_number UNIQUE (tenant_id, ticket_number),
    CONSTRAINT fk_tickets_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_creator_membership
        FOREIGN KEY (tenant_id, created_by_user_id)
        REFERENCES tenant_memberships (tenant_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_tickets_assignee_membership
        FOREIGN KEY (tenant_id, current_assignee_user_id)
        REFERENCES tenant_memberships (tenant_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT chk_tickets_number_positive CHECK (ticket_number >= 1),
    CONSTRAINT chk_tickets_status CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    CONSTRAINT chk_tickets_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT'))
);

CREATE INDEX idx_tickets_tenant_created         ON tickets (tenant_id, created_at DESC);
CREATE INDEX idx_tickets_tenant_status_priority ON tickets (tenant_id, status, priority, updated_at DESC);
CREATE INDEX idx_tickets_tenant_assignee        ON tickets (tenant_id, current_assignee_user_id, status);

-- 6. Ticket Assignments (Full assignment lifecycle; at most one active assignment per ticket)
CREATE TABLE ticket_assignments (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID        NOT NULL,
    ticket_id           UUID        NOT NULL,
    assignee_user_id    UUID        NOT NULL,
    assigned_by_user_id UUID        NOT NULL,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    note                TEXT        NULL,
    assigned_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unassigned_at       TIMESTAMPTZ NULL,
    CONSTRAINT fk_assignments_ticket
        FOREIGN KEY (tenant_id, ticket_id)
        REFERENCES tickets (tenant_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_assignee_membership
        FOREIGN KEY (tenant_id, assignee_user_id)
        REFERENCES tenant_memberships (tenant_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_assignments_assigner_membership
        FOREIGN KEY (tenant_id, assigned_by_user_id)
        REFERENCES tenant_memberships (tenant_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT chk_assignments_active_unassigned CHECK (
        (is_active = TRUE AND unassigned_at IS NULL)
        OR (is_active = FALSE AND unassigned_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX uq_ticket_assignments_active
    ON ticket_assignments (tenant_id, ticket_id)
    WHERE is_active = TRUE;

CREATE INDEX idx_assignments_tenant_ticket_time
    ON ticket_assignments (tenant_id, ticket_id, assigned_at DESC);

-- 7. Ticket Activities (Immutable append-only audit trail per ticket)
CREATE TABLE ticket_activities (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL,
    ticket_id     UUID         NOT NULL,
    actor_user_id UUID         NOT NULL,
    action_type   VARCHAR(40)  NOT NULL,
    from_value    VARCHAR(120) NULL,
    to_value      VARCHAR(120) NULL,
    details       JSONB        NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_activities_ticket
        FOREIGN KEY (tenant_id, ticket_id)
        REFERENCES tickets (tenant_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_activities_actor_membership
        FOREIGN KEY (tenant_id, actor_user_id)
        REFERENCES tenant_memberships (tenant_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT chk_activities_action_type CHECK (
        action_type IN (
            'TICKET_CREATED',
            'TICKET_ASSIGNED',
            'TICKET_REASSIGNED',
            'STATUS_CHANGED',
            'PRIORITY_CHANGED'
        )
    )
);

CREATE INDEX idx_activities_tenant_ticket_time
    ON ticket_activities (tenant_id, ticket_id, created_at DESC);
