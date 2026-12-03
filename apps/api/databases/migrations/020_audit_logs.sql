
-- =========================================
-- RESTAURANT OS
-- Migration 020: Audit Logs
-- =========================================

-- Audit logs record important actions performed
-- by users, customers, integrations and the system.

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID,

    -- Who performed the action?
    actor_type VARCHAR(20) NOT NULL
        CHECK (
            actor_type IN (
                'user',
                'customer',
                'system',
                'integration'
            )
        ),

    -- Appwrite user ID or another external actor identifier.
    -- It is required for authenticated staff users,
    -- but may be NULL for anonymous customers and system actions.
    actor_user_id VARCHAR(255),

    -- What happened?
    action VARCHAR(100) NOT NULL,

    entity_type VARCHAR(100) NOT NULL,

    entity_id UUID,

    -- Data before and after the operation.
    before_data JSONB,
    after_data JSONB,

    -- Additional technical information.
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    request_id VARCHAR(255),

    ip_address INET,

    user_agent TEXT,

    source VARCHAR(20) NOT NULL DEFAULT 'web'
        CHECK (
            source IN (
                'web',
                'mobile',
                'api',
                'system'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CHECK (
        actor_type <> 'user'
        OR actor_user_id IS NOT NULL
    )
);


-- Indexes
CREATE INDEX idx_audit_logs_restaurant
    ON audit_logs(restaurant_id, created_at DESC);

CREATE INDEX idx_audit_logs_location
    ON audit_logs(location_id, created_at DESC);

CREATE INDEX idx_audit_logs_actor
    ON audit_logs(actor_user_id, created_at DESC)
    WHERE actor_user_id IS NOT NULL;

CREATE INDEX idx_audit_logs_entity
    ON audit_logs(entity_type, entity_id);

CREATE INDEX idx_audit_logs_action
    ON audit_logs(action, created_at DESC);

CREATE INDEX idx_audit_logs_request
    ON audit_logs(request_id)
    WHERE request_id IS NOT NULL;
