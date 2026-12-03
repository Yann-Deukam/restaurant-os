
-- =========================================
-- RESTAURANT OS
-- Migration 011: Orders
-- =========================================

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    location_id UUID NOT NULL,

    session_id UUID,
    guest_id UUID,

    order_number BIGINT GENERATED ALWAYS AS IDENTITY,

    order_type VARCHAR(20) NOT NULL DEFAULT 'dine_in'
        CHECK (
            order_type IN (
                'dine_in',
                'takeaway',
                'delivery'
            )
        ),

    status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'confirmed',
                'preparing',
                'ready',
                'served',
                'cancelled'
            )
        ),

    notes TEXT,

    subtotal BIGINT NOT NULL DEFAULT 0
        CHECK (subtotal >= 0),

    discount_total BIGINT NOT NULL DEFAULT 0
        CHECK (discount_total >= 0),

    tax_total BIGINT NOT NULL DEFAULT 0
        CHECK (tax_total >= 0),

    total BIGINT NOT NULL DEFAULT 0
        CHECK (total >= 0),

    currency CHAR(3) NOT NULL DEFAULT 'XAF'
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- The location must belong to the specified restaurant.
    CONSTRAINT fk_order_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    -- A dine-in order must reference a session
    -- at the same location.
    CONSTRAINT fk_order_session
        FOREIGN KEY (session_id, location_id)
        REFERENCES table_sessions(id, location_id)
        ON DELETE RESTRICT,

    -- A guest must belong to the referenced session.
    CONSTRAINT fk_order_guest
        FOREIGN KEY (guest_id, session_id)
        REFERENCES table_session_guests(id, session_id)
        ON DELETE RESTRICT,

    CHECK (
        (
            order_type = 'dine_in'
            AND session_id IS NOT NULL
        )
        OR
        (
            order_type IN ('takeaway', 'delivery')
            AND session_id IS NULL
        )
    ),

    CHECK (
        guest_id IS NULL OR session_id IS NOT NULL
    ),

    CHECK (
        confirmed_at IS NULL
        OR confirmed_at >= placed_at
    ),

    UNIQUE (id, location_id),
    UNIQUE (id, restaurant_id),
    UNIQUE (id, location_id, restaurant_id),
    UNIQUE (location_id, order_number)
);


CREATE INDEX idx_orders_location_status
    ON orders(location_id, status);

CREATE INDEX idx_orders_session
    ON orders(session_id);

CREATE INDEX idx_orders_restaurant
    ON orders(restaurant_id);

CREATE INDEX idx_orders_placed_at
    ON orders(placed_at);
