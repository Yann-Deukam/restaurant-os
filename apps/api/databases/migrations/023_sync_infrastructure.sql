
-- =========================================
-- RESTAURANT OS
-- Migration 023: Sync Infrastructure
-- =========================================

-- This migration prepares:
-- 1. API request idempotency
-- 2. Outgoing synchronization events
-- 3. Incoming synchronization events
-- 4. Local and cloud server identities
--
-- It does NOT implement the synchronization worker.


-- =========================================
-- 1. Synchronization nodes
-- =========================================

-- A node represents a server installation.
-- Examples:
-- - Cloud server
-- - Restaurant local server (mini-PC)

CREATE TABLE sync_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    installation_id UUID NOT NULL UNIQUE
        DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID,

    node_type VARCHAR(20) NOT NULL
        CHECK (node_type IN ('cloud', 'local')),

    name VARCHAR(150) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'disabled')),

    last_seen_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    -- A local node must be assigned to a specific location.
    CHECK (
        node_type <> 'local'
        OR location_id IS NOT NULL
    ),

    UNIQUE (id, restaurant_id)
);


CREATE INDEX idx_sync_nodes_restaurant
    ON sync_nodes(restaurant_id);

CREATE INDEX idx_sync_nodes_status
    ON sync_nodes(status);

CREATE INDEX idx_sync_nodes_last_seen
    ON sync_nodes(last_seen_at);


-- =========================================
-- 2. API idempotency records
-- =========================================

-- Prevents duplicate operations when a client retries
-- a request after a timeout or network interruption.

CREATE TABLE idempotency_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    idempotency_key VARCHAR(255) NOT NULL
        CHECK (LENGTH(TRIM(idempotency_key)) > 0),

    request_hash VARCHAR(64) NOT NULL
        CHECK (LENGTH(request_hash) = 64),

    response_status INTEGER
        CHECK (
            response_status IS NULL
            OR response_status BETWEEN 100 AND 599
        ),

    response_body JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    completed_at TIMESTAMPTZ,

    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '7 days'),

    UNIQUE (restaurant_id, idempotency_key),

    CHECK (
        (
            completed_at IS NULL
            AND response_status IS NULL
        )
        OR
        (
            completed_at IS NOT NULL
            AND response_status IS NOT NULL
        )
    ),

    CHECK (expires_at > created_at)
);


CREATE INDEX idx_idempotency_records_expiration
    ON idempotency_records(expires_at);


-- =========================================
-- 3. Synchronization outbox
-- =========================================

-- Every important local change can produce an event.
-- Events are stored in the same database transaction
-- as the business operation that generated them.

CREATE TABLE sync_outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID,

    source_node_id UUID NOT NULL,

    aggregate_type VARCHAR(100) NOT NULL,

    aggregate_id UUID NOT NULL,

    aggregate_version BIGINT NOT NULL
        CHECK (aggregate_version > 0),

    event_type VARCHAR(150) NOT NULL,

    payload JSONB NOT NULL,

    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    published_at TIMESTAMPTZ,

    attempt_count INTEGER NOT NULL DEFAULT 0
        CHECK (attempt_count >= 0),

    next_attempt_at TIMESTAMPTZ,

    last_error TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (source_node_id, restaurant_id)
        REFERENCES sync_nodes(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (
        source_node_id,
        aggregate_type,
        aggregate_id,
        aggregate_version
    )
);


-- Pending events ready for publication.
CREATE INDEX idx_sync_outbox_pending
    ON sync_outbox(
        COALESCE(next_attempt_at, created_at),
        created_at
    )
    WHERE published_at IS NULL;

CREATE INDEX idx_sync_outbox_restaurant
    ON sync_outbox(restaurant_id, created_at);

CREATE INDEX idx_sync_outbox_aggregate
    ON sync_outbox(
        restaurant_id,
        aggregate_type,
        aggregate_id,
        aggregate_version
    );


-- =========================================
-- 4. Synchronization inbox
-- =========================================

-- Stores events received from another node.
-- A source event can only be processed once.

CREATE TABLE sync_inbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    source_node_id UUID NOT NULL,

    source_event_id UUID NOT NULL,

    aggregate_type VARCHAR(100) NOT NULL,

    aggregate_id UUID NOT NULL,

    aggregate_version BIGINT NOT NULL
        CHECK (aggregate_version > 0),

    event_type VARCHAR(150) NOT NULL,

    payload JSONB NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'processing',
                'applied',
                'failed'
            )
        ),

    attempt_count INTEGER NOT NULL DEFAULT 0
        CHECK (attempt_count >= 0),

    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    processed_at TIMESTAMPTZ,

    last_error TEXT,

    FOREIGN KEY (source_node_id, restaurant_id)
        REFERENCES sync_nodes(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (source_node_id, source_event_id),

    CHECK (
        (status = 'applied' AND processed_at IS NOT NULL)
        OR
        (status <> 'applied' AND processed_at IS NULL)
    )
);


CREATE INDEX idx_sync_inbox_pending
    ON sync_inbox(received_at)
    WHERE status IN ('pending', 'failed');

CREATE INDEX idx_sync_inbox_processing
    ON sync_inbox(received_at)
    WHERE status = 'processing';

CREATE INDEX idx_sync_inbox_restaurant
    ON sync_inbox(restaurant_id, received_at);

CREATE INDEX idx_sync_inbox_aggregate
    ON sync_inbox(
        restaurant_id,
        aggregate_type,
        aggregate_id,
        aggregate_version
    );
