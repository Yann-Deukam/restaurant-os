
-- =========================================
-- RESTAURANT OS
-- Migration 003: Dining tables and QR codes
-- =========================================

-- 1. Dining tables
CREATE TABLE dining_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    location_id UUID NOT NULL
        REFERENCES locations(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL,

    capacity SMALLINT NOT NULL DEFAULT 2
        CHECK (capacity > 0),

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (
            status IN (
                'active',
                'inactive',
                'maintenance'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (location_id, code),

    -- Used by later tables to verify table/location consistency.
    UNIQUE (id, location_id)
);


-- 2. Table QR codes
-- A table can have multiple QR code records over time,
-- but only one active QR code at a time.
CREATE TABLE table_qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    table_id UUID NOT NULL
        REFERENCES dining_tables(id) ON DELETE RESTRICT,

    public_token_hash VARCHAR(255) NOT NULL UNIQUE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,

    -- A revoked QR code cannot remain active.
    CHECK (revoked_at IS NULL OR is_active = FALSE)
);


-- Dining table indexes
CREATE INDEX idx_dining_tables_location
    ON dining_tables(location_id);

CREATE INDEX idx_dining_tables_status
    ON dining_tables(location_id, status);


-- QR code indexes
CREATE INDEX idx_table_qr_codes_table
    ON table_qr_codes(table_id);

-- Guarantees at most one active QR code per table.
CREATE UNIQUE INDEX uq_table_qr_codes_active_table
    ON table_qr_codes(table_id)
    WHERE is_active = TRUE;
