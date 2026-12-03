
-- =========================================
-- RESTAURANT OS
-- Migration 033: Service Charges & Tips
-- =========================================


-- =========================================
-- 1. SERVICE CHARGE CONFIGURATION
-- =========================================

CREATE TABLE service_charge_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    name VARCHAR(100) NOT NULL DEFAULT 'Service charge',

    calculation_type VARCHAR(20) NOT NULL
        CHECK (
            calculation_type IN ('fixed', 'percentage')
        ),

    -- For fixed: amount in the location currency.
    -- For percentage: basis points (10000 = 100%).
    calculation_value BIGINT NOT NULL
        CHECK (calculation_value >= 0),

    currency CHAR(3) NOT NULL DEFAULT 'XAF'
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    applies_to VARCHAR(20) NOT NULL DEFAULT 'dine_in'
        CHECK (
            applies_to IN (
                'dine_in',
                'takeaway',
                'delivery',
                'all'
            )
        ),

    is_taxable BOOLEAN NOT NULL DEFAULT FALSE,

    is_enabled BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_service_charge_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_service_charge_id_location
        UNIQUE (id, location_id),

    CONSTRAINT chk_service_charge_percentage
        CHECK (
            calculation_type <> 'percentage'
            OR calculation_value <= 10000
        )
);


CREATE INDEX idx_service_charge_settings_location
    ON service_charge_settings (
        location_id,
        is_enabled
    );


-- =========================================
-- 2. TIPS
-- =========================================

CREATE TABLE tips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    order_id UUID NOT NULL,

    -- Optional payment associated with this tip.
    -- The API must verify that the payment belongs
    -- to the same order and currency.
    payment_id UUID,

    amount BIGINT NOT NULL
        CHECK (amount > 0),

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'confirmed',
                'refunded',
                'cancelled'
            )
        ),

    recipient_type VARCHAR(20) NOT NULL DEFAULT 'staff'
        CHECK (
            recipient_type IN (
                'staff',
                'team',
                'restaurant'
            )
        ),

    recipient_user_id VARCHAR(255),

    recorded_by VARCHAR(255),

    confirmed_at TIMESTAMPTZ,

    refunded_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_tips_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_tips_order
        FOREIGN KEY (order_id, location_id, restaurant_id)
        REFERENCES orders(id, location_id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_tips_payment
        FOREIGN KEY (payment_id)
        REFERENCES payments(id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_tip_staff_recipient
        CHECK (
            recipient_type <> 'staff'
            OR recipient_user_id IS NOT NULL
        ),

    CONSTRAINT chk_tip_confirmed
        CHECK (
            status NOT IN ('confirmed', 'refunded')
            OR confirmed_at IS NOT NULL
        ),

    CONSTRAINT chk_tip_refunded
        CHECK (
            status <> 'refunded'
            OR refunded_at IS NOT NULL
        )
);


CREATE INDEX idx_tips_restaurant
    ON tips (restaurant_id, created_at DESC);

CREATE INDEX idx_tips_location
    ON tips (location_id, status, created_at DESC);

CREATE INDEX idx_tips_order
    ON tips (order_id);

CREATE INDEX idx_tips_payment
    ON tips (payment_id)
    WHERE payment_id IS NOT NULL;


-- =========================================
-- 3. SERVICE CHARGE SNAPSHOTS
-- =========================================

CREATE TABLE order_service_charges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    order_id UUID NOT NULL,

    service_charge_setting_id UUID,

    charge_name VARCHAR(100) NOT NULL,

    calculation_type VARCHAR(20) NOT NULL
        CHECK (
            calculation_type IN ('fixed', 'percentage')
        ),

    -- Percentage values are stored in basis points.
    -- Fixed values are stored in the order currency.
    calculation_value BIGINT NOT NULL
        CHECK (calculation_value >= 0),

    calculated_amount BIGINT NOT NULL
        CHECK (calculated_amount >= 0),

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    is_taxable BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_order_service_charge_order
        FOREIGN KEY (order_id, location_id, restaurant_id)
        REFERENCES orders(id, location_id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_order_service_charge_setting
        FOREIGN KEY (service_charge_setting_id, location_id)
        REFERENCES service_charge_settings(id, location_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_order_service_charge_percentage
        CHECK (
            calculation_type <> 'percentage'
            OR calculation_value <= 10000
        )
);


CREATE INDEX idx_order_service_charges_order
    ON order_service_charges (order_id);

CREATE INDEX idx_order_service_charges_setting
    ON order_service_charges (service_charge_setting_id)
    WHERE service_charge_setting_id IS NOT NULL;


-- =========================================
-- 4. PERMISSIONS
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'service_charges.read',
    'View service charges',
    'View service charge configuration.',
    'service_charges'
),
(
    'service_charges.manage',
    'Manage service charges',
    'Create and update service charge settings.',
    'service_charges'
),
(
    'tips.read',
    'View tips',
    'View tips recorded for orders.',
    'tips'
),
(
    'tips.manage',
    'Manage tips',
    'Record and manage tips.',
    'tips'
)
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 5. ROLE PERMISSIONS
-- =========================================

INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
-- Organization-wide access
('organization', 'owner', 'service_charges.read'),
('organization', 'owner', 'service_charges.manage'),
('organization', 'owner', 'tips.read'),
('organization', 'owner', 'tips.manage'),

('organization', 'admin', 'service_charges.read'),
('organization', 'admin', 'service_charges.manage'),
('organization', 'admin', 'tips.read'),
('organization', 'admin', 'tips.manage'),

-- Location access
('location', 'manager', 'service_charges.read'),
('location', 'manager', 'service_charges.manage'),
('location', 'manager', 'tips.read'),
('location', 'manager', 'tips.manage'),

('location', 'cashier', 'service_charges.read'),
('location', 'cashier', 'tips.read'),
('location', 'cashier', 'tips.manage'),

('location', 'server', 'tips.read'),
('location', 'server', 'tips.manage')

ON CONFLICT DO NOTHING;


-- =========================================
-- 6. END OF MIGRATION
-- =========================================
