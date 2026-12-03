
-- =========================================
-- RESTAURANT OS
-- Migration 009: Table sessions
-- =========================================

CREATE TABLE table_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    location_id UUID NOT NULL,
    table_id UUID NOT NULL,

    session_number BIGINT GENERATED ALWAYS AS IDENTITY,

    status VARCHAR(20) NOT NULL DEFAULT 'open'
        CHECK (
            status IN (
                'open',
                'closing',
                'closed',
                'cancelled'
            )
        ),

    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ,

    opened_by VARCHAR(255),
    closed_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_session_table
        FOREIGN KEY (table_id, location_id)
        REFERENCES dining_tables(id, location_id)
        ON DELETE RESTRICT,

    UNIQUE (id, location_id),
    UNIQUE (location_id, session_number),

    CHECK (
        (
            status IN ('open', 'closing')
            AND closed_at IS NULL
        )
        OR
        (
            status IN ('closed', 'cancelled')
            AND closed_at IS NOT NULL
        )
    ),

    CHECK (
        closed_at IS NULL
        OR closed_at >= opened_at
    )
);


-- A table cannot have two active sessions simultaneously.
CREATE UNIQUE INDEX idx_one_active_session_per_table
    ON table_sessions(table_id)
    WHERE status IN ('open', 'closing');


CREATE INDEX idx_table_sessions_location
    ON table_sessions(location_id, status);

CREATE INDEX idx_table_sessions_opened_at
    ON table_sessions(opened_at);
