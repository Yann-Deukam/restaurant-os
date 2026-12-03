
-- =========================================
-- RESTAURANT OS
-- Migration 032: Delivery Management
-- =========================================

-- Delivery records are created for delivery orders.
--
-- Staff authentication is handled by Appwrite.
-- Therefore, courier_user_id stores the Appwrite
-- user ID and is not a PostgreSQL foreign key.
--
-- Delivery fee currency is inherited from the order.
-- The API must ensure that the delivery record
-- belongs to an order of type "delivery".


-- =========================================
-- 1. Deliveries
-- =========================================

CREATE TABLE deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    order_id UUID NOT NULL,

    delivery_number BIGINT
        GENERATED ALWAYS AS IDENTITY,

    -- Recipient information
    recipient_name VARCHAR(150) NOT NULL,

    recipient_phone VARCHAR(50) NOT NULL,

    -- Delivery address snapshot
    address_line VARCHAR(255) NOT NULL,

    address_details TEXT,

    neighborhood VARCHAR(150),

    city VARCHAR(150) NOT NULL,

    region VARCHAR(150),

    country_code CHAR(2) NOT NULL DEFAULT 'CM',

    -- Optional GPS coordinates
    latitude NUMERIC(10, 7),

    longitude NUMERIC(10, 7),

    -- Delivery fee in the order currency.
    -- XAF/XOF amounts are stored as whole FCFA.
    delivery_fee BIGINT NOT NULL DEFAULT 0
        CHECK (delivery_fee >= 0),

    -- Appwrite user ID of the assigned courier
    courier_user_id VARCHAR(255),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'assigned',
                'picked_up',
                'in_transit',
                'delivered',
                'failed',
                'cancelled'
            )
        ),

    delivery_instructions TEXT,

    internal_notes TEXT,

    estimated_delivery_at TIMESTAMPTZ,

    assigned_at TIMESTAMPTZ,

    picked_up_at TIMESTAMPTZ,

    delivered_at TIMESTAMPTZ,

    failed_at TIMESTAMPTZ,

    cancelled_at TIMESTAMPTZ,

    failure_reason TEXT,

    created_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Tenant integrity
    CONSTRAINT fk_deliveries_order
        FOREIGN KEY (
            order_id,
            location_id,
            restaurant_id
        )
        REFERENCES orders (
            id,
            location_id,
            restaurant_id
        )
        ON DELETE RESTRICT,

    CONSTRAINT uq_delivery_order
        UNIQUE (order_id),

    CONSTRAINT uq_delivery_number
        UNIQUE (location_id, delivery_number),

    CONSTRAINT uq_delivery_id_restaurant
        UNIQUE (id, restaurant_id),

    -- Coordinate validation
    CONSTRAINT chk_delivery_latitude
        CHECK (
            latitude IS NULL
            OR latitude BETWEEN -90 AND 90
        ),

    CONSTRAINT chk_delivery_longitude
        CHECK (
            longitude IS NULL
            OR longitude BETWEEN -180 AND 180
        ),

    CONSTRAINT chk_delivery_coordinates
        CHECK (
            (latitude IS NULL AND longitude IS NULL)
            OR
            (latitude IS NOT NULL AND longitude IS NOT NULL)
        ),

    -- Assignment validation
    CONSTRAINT chk_delivery_assignment
        CHECK (
            status NOT IN (
                'assigned',
                'picked_up',
                'in_transit',
                'delivered'
            )
            OR (
                courier_user_id IS NOT NULL
                AND assigned_at IS NOT NULL
            )
        ),

    -- Delivery timestamp validation
    CONSTRAINT chk_delivery_picked_up
        CHECK (
            status NOT IN (
                'picked_up',
                'in_transit',
                'delivered'
            )
            OR picked_up_at IS NOT NULL
        ),

    CONSTRAINT chk_delivery_delivered
        CHECK (
            status <> 'delivered'
            OR delivered_at IS NOT NULL
        ),

    CONSTRAINT chk_delivery_failed
        CHECK (
            status <> 'failed'
            OR (
                failed_at IS NOT NULL
                AND failure_reason IS NOT NULL
            )
        ),

    CONSTRAINT chk_delivery_cancelled
        CHECK (
            status <> 'cancelled'
            OR cancelled_at IS NOT NULL
        )
);


-- =========================================
-- 2. Delivery indexes
-- =========================================

CREATE INDEX idx_deliveries_restaurant
    ON deliveries (
        restaurant_id,
        created_at DESC
    );

CREATE INDEX idx_deliveries_location_status
    ON deliveries (
        location_id,
        status,
        created_at DESC
    );

CREATE INDEX idx_deliveries_courier
    ON deliveries (
        restaurant_id,
        courier_user_id,
        status
    )
    WHERE courier_user_id IS NOT NULL;

CREATE INDEX idx_deliveries_order
    ON deliveries (order_id);


-- =========================================
-- 3. Delivery status history
-- =========================================

CREATE TABLE delivery_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    delivery_id UUID NOT NULL,

    restaurant_id UUID NOT NULL,

    previous_status VARCHAR(20),

    new_status VARCHAR(20) NOT NULL
        CHECK (
            new_status IN (
                'pending',
                'assigned',
                'picked_up',
                'in_transit',
                'delivered',
                'failed',
                'cancelled'
            )
        ),

    changed_by VARCHAR(255),

    note TEXT,

    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_delivery_history_delivery
        FOREIGN KEY (delivery_id, restaurant_id)
        REFERENCES deliveries (id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_delivery_history_previous_status
        CHECK (
            previous_status IS NULL
            OR previous_status IN (
                'pending',
                'assigned',
                'picked_up',
                'in_transit',
                'delivered',
                'failed',
                'cancelled'
            )
        ),

    CONSTRAINT chk_delivery_history_status_change
        CHECK (
            previous_status IS NULL
            OR previous_status <> new_status
        )
);


CREATE INDEX idx_delivery_status_history
    ON delivery_status_history (
        delivery_id,
        changed_at DESC
    );


-- =========================================
-- 4. Delivery permissions
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'delivery.read',
    'View deliveries',
    'View delivery records and delivery status.',
    'delivery'
),
(
    'delivery.create',
    'Create deliveries',
    'Create delivery records for customer orders.',
    'delivery'
),
(
    'delivery.manage',
    'Manage deliveries',
    'Update delivery details and manage delivery operations.',
    'delivery'
),
(
    'delivery.assign',
    'Assign delivery couriers',
    'Assign and reassign delivery couriers.',
    'delivery'
)
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 5. Role permissions
-- =========================================

INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
-- Organization-wide access
('organization', 'owner', 'delivery.read'),
('organization', 'owner', 'delivery.create'),
('organization', 'owner', 'delivery.manage'),
('organization', 'owner', 'delivery.assign'),

('organization', 'admin', 'delivery.read'),
('organization', 'admin', 'delivery.create'),
('organization', 'admin', 'delivery.manage'),
('organization', 'admin', 'delivery.assign'),

-- Location access
('location', 'manager', 'delivery.read'),
('location', 'manager', 'delivery.create'),
('location', 'manager', 'delivery.manage'),
('location', 'manager', 'delivery.assign'),

('location', 'cashier', 'delivery.read'),
('location', 'cashier', 'delivery.create'),

('location', 'server', 'delivery.read'),
('location', 'server', 'delivery.create')

ON CONFLICT DO NOTHING;


-- =========================================
-- 6. End of migration
-- =========================================
