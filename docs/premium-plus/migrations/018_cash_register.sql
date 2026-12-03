
-- =========================================
-- RESTAURANT OS
-- Premium+ Feature
-- Migration 018: Cash Register
-- =========================================

-- 1. Cash registers
CREATE TABLE cash_registers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    location_id UUID NOT NULL
        REFERENCES locations(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (location_id, code),
    UNIQUE (id, location_id)
);


-- 2. Cash register sessions
CREATE TABLE cash_register_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    register_id UUID NOT NULL,
    location_id UUID NOT NULL,

    opened_by VARCHAR(255) NOT NULL,
    closed_by VARCHAR(255),

    status VARCHAR(20) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'closed')),

    opening_float BIGINT NOT NULL DEFAULT 0
        CHECK (opening_float >= 0),

    expected_cash BIGINT
        CHECK (expected_cash IS NULL OR expected_cash >= 0),

    counted_cash BIGINT
        CHECK (counted_cash IS NULL OR counted_cash >= 0),

    cash_difference BIGINT,

    opening_note TEXT,
    closing_note TEXT,

    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (register_id, location_id)
        REFERENCES cash_registers(id, location_id)
        ON DELETE RESTRICT,

    UNIQUE (id, location_id),

    CHECK (
        (
            status = 'open'
            AND closed_at IS NULL
            AND closed_by IS NULL
            AND expected_cash IS NULL
            AND counted_cash IS NULL
            AND cash_difference IS NULL
        )
        OR
        (
            status = 'closed'
            AND closed_at IS NOT NULL
            AND closed_by IS NOT NULL
            AND expected_cash IS NOT NULL
            AND counted_cash IS NOT NULL
            AND cash_difference IS NOT NULL
        )
    )
);


-- One active session per register.
CREATE UNIQUE INDEX idx_one_open_session_per_register
    ON cash_register_sessions(register_id)
    WHERE status = 'open';


-- 3. Cash movements
CREATE TABLE cash_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    session_id UUID NOT NULL
        REFERENCES cash_register_sessions(id) ON DELETE RESTRICT,

    movement_type VARCHAR(20) NOT NULL
        CHECK (
            movement_type IN (
                'cash_in',
                'cash_out'
            )
        ),

    amount BIGINT NOT NULL
        CHECK (amount > 0),

    reason VARCHAR(255) NOT NULL,
    description TEXT,

    reference VARCHAR(255),

    recorded_by VARCHAR(255) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 4. Optional link between payments and cash sessions.
ALTER TABLE payments
ADD COLUMN cash_register_session_id UUID
REFERENCES cash_register_sessions(id) ON DELETE RESTRICT;


-- Indexes
CREATE INDEX idx_cash_registers_location
    ON cash_registers(location_id);

CREATE INDEX idx_cash_sessions_register
    ON cash_register_sessions(register_id, opened_at);

CREATE INDEX idx_cash_sessions_location
    ON cash_register_sessions(location_id, status);

CREATE INDEX idx_cash_movements_session
    ON cash_movements(session_id, created_at);

CREATE INDEX idx_payments_cash_session
    ON payments(cash_register_session_id);
