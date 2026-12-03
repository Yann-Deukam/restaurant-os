
-- =========================================
-- RESTAURANT OS
-- Migration 024: Promotions & Discounts
-- =========================================

-- A promotion belongs to one restaurant.
-- An empty promotion_locations table means
-- the promotion applies to all restaurant locations.
--
-- All discount calculations must be performed
-- and validated by the API.


-- =========================================
-- 1. Promotions
-- =========================================

CREATE TABLE promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    code VARCHAR(50) NOT NULL
        CHECK (LENGTH(TRIM(code)) > 0),

    name VARCHAR(150) NOT NULL,

    description TEXT,

    discount_type VARCHAR(20) NOT NULL
        CHECK (
            discount_type IN ('percentage', 'fixed')
        ),

    -- Percentage: basis points.
    -- Example: 1000 = 10%.
    -- Fixed: amount in the promotion currency.
    discount_value BIGINT NOT NULL
        CHECK (discount_value > 0),

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    max_discount_amount BIGINT
        CHECK (
            max_discount_amount IS NULL
            OR max_discount_amount > 0
        ),

    min_order_amount BIGINT NOT NULL DEFAULT 0
        CHECK (min_order_amount >= 0),

    applies_to VARCHAR(20) NOT NULL DEFAULT 'both'
        CHECK (
            applies_to IN (
                'dine_in',
                'takeaway',
                'delivery',
                'both',
                'all'
            )
        ),

    usage_limit INTEGER
        CHECK (usage_limit IS NULL OR usage_limit > 0),

    usage_count INTEGER NOT NULL DEFAULT 0
        CHECK (usage_count >= 0),

    starts_at TIMESTAMPTZ NOT NULL,

    ends_at TIMESTAMPTZ,

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (
            status IN ('active', 'paused', 'archived')
        ),

    created_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, restaurant_id),
    UNIQUE (id, restaurant_id, currency),

    CHECK (
        discount_type <> 'percentage'
        OR discount_value <= 10000
    ),

    CHECK (
        ends_at IS NULL
        OR ends_at > starts_at
    ),

    CHECK (
        usage_limit IS NULL
        OR usage_count <= usage_limit
    )
);


-- Promotion codes are unique regardless of letter case.
CREATE UNIQUE INDEX idx_promotions_unique_code
    ON promotions(restaurant_id, LOWER(TRIM(code)));


CREATE INDEX idx_promotions_restaurant_status
    ON promotions(restaurant_id, status);

CREATE INDEX idx_promotions_validity
    ON promotions(starts_at, ends_at);


-- =========================================
-- 2. Promotion location restrictions
-- =========================================

-- If no location is associated with a promotion,
-- it is available at every location of the restaurant.

CREATE TABLE promotion_locations (
    promotion_id UUID NOT NULL,

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (promotion_id, location_id),

    FOREIGN KEY (promotion_id, restaurant_id)
        REFERENCES promotions(id, restaurant_id)
        ON DELETE CASCADE,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT
);


CREATE INDEX idx_promotion_locations_location
    ON promotion_locations(location_id);


-- =========================================
-- 3. Promotion menu item restrictions
-- =========================================

-- If no menu item is associated with a promotion,
-- it applies to the entire eligible order.
--
-- Otherwise, the discount applies only to
-- the selected eligible menu items.

CREATE TABLE promotion_menu_items (
    promotion_id UUID NOT NULL,

    restaurant_id UUID NOT NULL,

    menu_item_id UUID NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (promotion_id, menu_item_id),

    FOREIGN KEY (promotion_id, restaurant_id)
        REFERENCES promotions(id, restaurant_id)
        ON DELETE CASCADE,

    FOREIGN KEY (menu_item_id, restaurant_id)
        REFERENCES menu_items(id, restaurant_id)
        ON DELETE RESTRICT
);


CREATE INDEX idx_promotion_menu_items_item
    ON promotion_menu_items(menu_item_id);


-- =========================================
-- 4. Promotion redemptions
-- =========================================

-- Records discounts actually granted to orders.
-- The API must create the redemption and update
-- usage_count within the same database transaction.
--
-- A reversed redemption is retained for history.
-- An order can have only one active promotion at a time.

CREATE TABLE promotion_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    promotion_id UUID NOT NULL,

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    order_id UUID NOT NULL,

    discount_amount BIGINT NOT NULL
        CHECK (discount_amount > 0),

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    status VARCHAR(20) NOT NULL DEFAULT 'applied'
        CHECK (
            status IN ('applied', 'reversed')
        ),

    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    reversed_at TIMESTAMPTZ,

    reversed_by VARCHAR(255),

    reversal_reason TEXT,

    FOREIGN KEY (promotion_id, restaurant_id, currency)
        REFERENCES promotions(id, restaurant_id, currency)
        ON DELETE RESTRICT,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (order_id, location_id)
        REFERENCES orders(id, location_id)
        ON DELETE RESTRICT,

    CHECK (
        (status = 'applied' AND reversed_at IS NULL)
        OR
        (status = 'reversed' AND reversed_at IS NOT NULL)
    )
);


-- Only one active promotion redemption per order.
-- Reversed redemptions remain available for audit/history.
CREATE UNIQUE INDEX idx_promotion_redemptions_active_order
    ON promotion_redemptions(order_id)
    WHERE status = 'applied';


CREATE INDEX idx_promotion_redemptions_promotion
    ON promotion_redemptions(promotion_id, applied_at DESC);

CREATE INDEX idx_promotion_redemptions_restaurant
    ON promotion_redemptions(restaurant_id, applied_at DESC);

CREATE INDEX idx_promotion_redemptions_order
    ON promotion_redemptions(order_id);


-- =========================================
-- 5. Promotion permissions
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'promotions.read',
    'View promotions',
    'View available promotional campaigns and their usage.',
    'promotions'
),
(
    'promotions.manage',
    'Manage promotions',
    'Create, update, pause and archive promotions.',
    'promotions'
),
(
    'promotions.apply',
    'Apply promotions',
    'Apply valid promotional codes to customer orders.',
    'promotions'
)
ON CONFLICT (code) DO NOTHING;


-- Managers can manage promotions.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
('location', 'manager', 'promotions.read'),
('location', 'manager', 'promotions.manage'),
('location', 'manager', 'promotions.apply')
ON CONFLICT DO NOTHING;


-- Cashiers can view and apply promotions.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
('location', 'cashier', 'promotions.read'),
('location', 'cashier', 'promotions.apply')
ON CONFLICT DO NOTHING;


-- Servers can view and apply promotions to orders.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
('location', 'server', 'promotions.read'),
('location', 'server', 'promotions.apply')
ON CONFLICT DO NOTHING;
