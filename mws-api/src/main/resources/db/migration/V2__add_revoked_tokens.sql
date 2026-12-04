-- =============================================================================
-- MWS Helpdesk & Workflow Management SaaS
-- V2: Revoked JWT tokens table for MVP logout / token invalidation
-- =============================================================================

CREATE TABLE revoked_tokens (
    token_id   UUID        PRIMARY KEY,
    tenant_id  UUID        NOT NULL,
    user_id    UUID        NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_revoked_tokens_membership
        FOREIGN KEY (tenant_id, user_id)
        REFERENCES tenant_memberships (tenant_id, user_id) ON DELETE CASCADE
);

CREATE INDEX idx_revoked_tokens_expires_at ON revoked_tokens (expires_at);
CREATE INDEX idx_revoked_tokens_tenant_user ON revoked_tokens (tenant_id, user_id);
