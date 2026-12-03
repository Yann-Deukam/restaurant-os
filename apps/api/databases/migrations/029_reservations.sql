
-- =========================================
-- RESTAURANT OS
-- Migration 029: Table Reservations
-- =========================================

-- A reservation is independent from a table session
-- and from an order.
--
-- A reservation may be created without assigning
-- a table immediately.
--
-- Table availability and conflicting assignments
-- must be checked transactionally by the API.


-- =========================================
-- 1. Reservations
-- =========================================

CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID NOT NULL,

    reservation_number BIGINT
        GENERATED ALWAYS AS IDENTITY,

    confirmation_code VARCHAR(30),

    -- Customer details. Customers do not need
    -- an application account to make a reservation.
    customer_name VARCHAR(150) NOT NULL,

    customer_phone VARCHAR(50) NOT NULL,

    customer_email VARCHAR(255),

    party_size SMALLINT NOT NULL
        CHECK (party_size > 0),

    starts_at TIMESTAMPTZ NOT NULL,

    ends_at TIMESTAMPTZ NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'confirmed',
                'seated',
                'completed',
                'cancelled',
                'no_show'
            )
        ),

    source VARCHAR(20) NOT NULL DEFAULT 'staff'
        CHECK (
            source IN (
                'web',
                'phone',
                'walk_in',
                'qr',
                'staff'
            )
        ),

    special_requests TEXT,

    internal_notes TEXT,

    created_by VARCHAR(255),

    confirmed_by VARCHAR(255),

    confirmed_at TIMESTAMPTZ,

    seated_at TIMESTAMPTZ,

    completed_at TIMESTAMPTZ,

    cancelled_at TIMESTAMPTZ,

    cancellation_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (id, location_id),

    UNIQUE (restaurant_id, reservation_number),

    CHECK (ends_at > starts_at),

    CHECK (
        (status = 'confirmed' AND confirmed_at IS NOT NULL)
        OR status <> 'confirmed'
    ),

    CHECK (
        (status = 'seated' AND seated_at IS NOT NULL)
        OR status <> 'seated'
    ),

    CHECK (
        (status = 'completed' AND completed_at IS NOT NULL)
        OR status <> 'completed'
    ),

    CHECK (
        (status = 'cancelled' AND cancelled_at IS NOT NULL)
        OR status <> 'cancelled'
    )
);


CREATE UNIQUE INDEX idx_reservations_confirmation_code
    ON reservations(restaurant_id, confirmation_code)
    WHERE confirmation_code IS NOT NULL;


CREATE INDEX idx_reservations_location_schedule
    ON reservations(location_id, starts_at, ends_at);

CREATE INDEX idx_reservations_customer_phone
    ON reservations(restaurant_id, customer_phone);

CREATE INDEX idx_reservations_status
    ON reservations(location_id, status, starts_at);

CREATE INDEX idx_reservations_restaurant
    ON reservations(restaurant_id, starts_at DESC);


-- =========================================
-- 2. Reservation table assignments
-- =========================================

-- A reservation can have one or multiple tables.
-- Table assignment may happen after the reservation
-- has been created.

CREATE TABLE reservation_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    reservation_id UUID NOT NULL,

    location_id UUID NOT NULL,

    table_id UUID NOT NULL,

    assigned_by VARCHAR(255),

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    notes TEXT,

    FOREIGN KEY (reservation_id, location_id)
        REFERENCES reservations(id, location_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (table_id, location_id)
        REFERENCES dining_tables(id, location_id)
        ON DELETE RESTRICT,

    UNIQUE (reservation_id, table_id)
);


CREATE INDEX idx_reservation_tables_table
    ON reservation_tables(table_id);


CREATE INDEX idx_reservation_tables_reservation
    ON reservation_tables(reservation_id);


-- =========================================
-- 3. Reservation status history
-- =========================================


CREATE TABLE reservation_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    reservation_id UUID NOT NULL,
    location_id UUID NOT NULL,

    previous_status VARCHAR(20),

    new_status VARCHAR(20) NOT NULL
        CHECK (
            new_status IN (
                'pending',
                'confirmed',
                'seated',
                'completed',
                'cancelled',
                'no_show'
            )
        ),

    changed_by VARCHAR(255),

    note TEXT,

    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (reservation_id, location_id)
        REFERENCES reservations(id, location_id)
        ON DELETE RESTRICT
);


CREATE INDEX idx_reservation_history
    ON reservation_status_history(
        reservation_id,
        changed_at DESC
    );



-- =========================================
-- 4. Reservation permissions
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'reservations.read',
    'View reservations',
    'View reservations and their assigned tables.',
    'reservations'
),
(
    'reservations.create',
    'Create reservations',
    'Create customer reservations.',
    'reservations'
),
(
    'reservations.update',
    'Update reservations',
    'Modify reservation details and table assignments.',
    'reservations'
),
(
    'reservations.manage',
    'Manage reservations',
    'Confirm, cancel, complete and manage reservations.',
    'reservations'
)
ON CONFLICT (code) DO NOTHING;


-- Manager
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'manager', 'reservations.read'),
    ('location', 'manager', 'reservations.create'),
    ('location', 'manager', 'reservations.update'),
    ('location', 'manager', 'reservations.manage')
ON CONFLICT DO NOTHING;


-- Server
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'server', 'reservations.read'),
    ('location', 'server', 'reservations.create'),
    ('location', 'server', 'reservations.update')
ON CONFLICT DO NOTHING;


-- Cashier
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'cashier', 'reservations.read'),
    ('location', 'cashier', 'reservations.create'),
    ('location', 'cashier', 'reservations.update')
ON CONFLICT DO NOTHING;


-- =========================================
-- 5. End of migration
-- =========================================
