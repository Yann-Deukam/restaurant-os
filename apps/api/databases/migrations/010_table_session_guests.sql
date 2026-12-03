
-- =========================================
-- RESTAURANT OS
-- Migration 010: Table session guests
-- =========================================

CREATE TABLE table_session_guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    session_id UUID NOT NULL
        REFERENCES table_sessions(id) ON DELETE RESTRICT,

    guest_number SMALLINT NOT NULL
        CHECK (guest_number > 0),

    display_name VARCHAR(100),

    -- Store only the hash of the public guest token.
    public_token_hash VARCHAR(255) NOT NULL UNIQUE,

    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    UNIQUE (session_id, guest_number),
    UNIQUE (id, session_id)
);


CREATE INDEX idx_session_guests_session
    ON table_session_guests(session_id);

CREATE INDEX idx_session_guests_active
    ON table_session_guests(session_id)
    WHERE is_active = TRUE;
