
-- =========================================
-- 030 - CUSTOMER MANAGEMENT
-- Restaurant OS
-- =========================================

-- -----------------------------------------
-- 1. CUSTOMERS
-- -----------------------------------------

CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    customer_number BIGINT GENERATED ALWAYS AS IDENTITY,

    full_name VARCHAR(150) NOT NULL,

    phone VARCHAR(30),
    phone_normalized VARCHAR(20),

    email VARCHAR(255),

    preferred_language VARCHAR(2) NOT NULL DEFAULT 'fr'
        CHECK (preferred_language IN ('fr', 'en')),

    marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
    marketing_consent_at TIMESTAMPTZ,

    internal_notes TEXT,

    last_visit_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, restaurant_id),
    UNIQUE (restaurant_id, customer_number),

    CHECK (
        marketing_consent = FALSE
        OR marketing_consent_at IS NOT NULL
    )
);

CREATE INDEX idx_customers_restaurant
    ON customers (restaurant_id);

CREATE INDEX idx_customers_phone
    ON customers (restaurant_id, phone_normalized)
    WHERE phone_normalized IS NOT NULL;

CREATE INDEX idx_customers_name
    ON customers (restaurant_id, full_name);


-- -----------------------------------------
-- 2. CUSTOMER ORDERS
-- -----------------------------------------

CREATE TABLE customer_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL,
    restaurant_id UUID NOT NULL,

    order_id UUID NOT NULL,
    location_id UUID NOT NULL,

    linked_by VARCHAR(255),

    linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (customer_id, restaurant_id)
        REFERENCES customers(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (order_id, location_id)
        REFERENCES orders(id, location_id)
        ON DELETE RESTRICT,

    UNIQUE (customer_id, order_id)
);

CREATE INDEX idx_customer_orders_customer
    ON customer_orders (customer_id, linked_at DESC);

CREATE INDEX idx_customer_orders_order
    ON customer_orders (order_id);


-- -----------------------------------------
-- 3. CUSTOMER RESERVATIONS
-- -----------------------------------------

CREATE TABLE customer_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL,
    restaurant_id UUID NOT NULL,

    reservation_id UUID NOT NULL,
    location_id UUID NOT NULL,

    linked_by VARCHAR(255),

    linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (customer_id, restaurant_id)
        REFERENCES customers(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (reservation_id, location_id)
        REFERENCES reservations(id, location_id)
        ON DELETE RESTRICT,

    UNIQUE (customer_id, reservation_id)
);

CREATE INDEX idx_customer_reservations_customer
    ON customer_reservations (customer_id, linked_at DESC);

CREATE INDEX idx_customer_reservations_reservation
    ON customer_reservations (reservation_id);


-- -----------------------------------------
-- 4. PERMISSIONS
-- -----------------------------------------

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'customers.read',
    'View customers',
    'View customer profiles and history.',
    'customers'
),
(
    'customers.manage',
    'Manage customers',
    'Create and update customer profiles.',
    'customers'
)
ON CONFLICT (code) DO NOTHING;


-- -----------------------------------------
-- 5. ROLE PERMISSIONS
-- -----------------------------------------

INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
-- Organization-wide access
('organization', 'owner', 'customers.read'),
('organization', 'owner', 'customers.manage'),
('organization', 'admin', 'customers.read'),
('organization', 'admin', 'customers.manage'),

-- Location access
('location', 'manager', 'customers.read'),
('location', 'manager', 'customers.manage'),
('location', 'cashier', 'customers.read'),
('location', 'cashier', 'customers.manage'),
('location', 'server', 'customers.read'),
('location', 'server', 'customers.manage')
ON CONFLICT DO NOTHING;
