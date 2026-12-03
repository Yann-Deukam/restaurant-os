
-- =========================================
-- RESTAURANT OS
-- Migration 035: Reference Data
-- =========================================


-- =========================================
-- 1. COUNTRIES
-- =========================================

CREATE TABLE countries (
    code CHAR(2) PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    default_currency CHAR(3) NOT NULL,

    default_language VARCHAR(2) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE
);


-- =========================================
-- 2. CURRENCIES
-- =========================================

CREATE TABLE currencies (
    code CHAR(3) PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    symbol VARCHAR(10) NOT NULL,

    decimal_places SMALLINT NOT NULL
        CHECK (decimal_places BETWEEN 0 AND 4),

    is_active BOOLEAN NOT NULL DEFAULT TRUE
);


INSERT INTO currencies (
    code,
    name,
    symbol,
    decimal_places
)
VALUES
('XAF', 'Central African CFA franc', 'FCFA', 0),
('XOF', 'West African CFA franc', 'FCFA', 0),
('EUR', 'Euro', '€', 2),
('USD', 'US Dollar', '$', 2)
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 3. LANGUAGES
-- =========================================

CREATE TABLE languages (
    code VARCHAR(2) PRIMARY KEY,

    name VARCHAR(50) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE
);


INSERT INTO languages (code, name)
VALUES
('fr', 'Français'),
('en', 'English')
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 4. COUNTRY REFERENCE DATA
-- =========================================

INSERT INTO countries (
    code,
    name,
    default_currency,
    default_language
)
VALUES
('CM', 'Cameroon', 'XAF', 'fr'),
('CI', 'Côte d’Ivoire', 'XOF', 'fr'),
('SN', 'Senegal', 'XOF', 'fr'),
('GA', 'Gabon', 'XAF', 'fr'),
('TD', 'Chad', 'XAF', 'fr'),
('FR', 'France', 'EUR', 'fr'),
('US', 'United States', 'USD', 'en')
ON CONFLICT (code) DO NOTHING;


-- Ensure country defaults reference valid data.

ALTER TABLE countries
    ADD CONSTRAINT fk_countries_currency
    FOREIGN KEY (default_currency)
    REFERENCES currencies(code)
    ON DELETE RESTRICT;

ALTER TABLE countries
    ADD CONSTRAINT fk_countries_language
    FOREIGN KEY (default_language)
    REFERENCES languages(code)
    ON DELETE RESTRICT;


-- =========================================
-- 5. PAYMENT METHODS
-- =========================================

CREATE TABLE payment_methods (
    code VARCHAR(30) PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    requires_provider_confirmation BOOLEAN NOT NULL DEFAULT FALSE
);


INSERT INTO payment_methods (
    code,
    name,
    requires_provider_confirmation
)
VALUES
('cash', 'Cash', FALSE),
('mtn_momo', 'MTN Mobile Money', TRUE),
('orange_money', 'Orange Money', TRUE),
('card', 'Card', TRUE)
ON CONFLICT (code) DO NOTHING;


-- Link payment records to the reference catalog.

ALTER TABLE payments
    ADD CONSTRAINT fk_payments_payment_method
    FOREIGN KEY (payment_method)
    REFERENCES payment_methods(code)
    ON DELETE RESTRICT;


-- =========================================
-- 6. ORDER TYPES
-- =========================================

CREATE TABLE order_types (
    code VARCHAR(30) PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE
);


INSERT INTO order_types (code, name)
VALUES
('dine_in', 'Dine in'),
('takeaway', 'Takeaway'),
('delivery', 'Delivery')
ON CONFLICT (code) DO NOTHING;


-- Link orders to the reference catalog.

ALTER TABLE orders
    ADD CONSTRAINT fk_orders_order_type
    FOREIGN KEY (order_type)
    REFERENCES order_types(code)
    ON DELETE RESTRICT;


-- =========================================
-- 7. RESTAURANT FEATURE CONFIGURATION
-- =========================================

-- This table stores restaurant-specific operational
-- feature configuration.
--
-- It does NOT grant subscription entitlements.
-- Paid feature access is managed separately by
-- migration 021 through plans and subscriptions.

CREATE TABLE restaurant_features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    feature_code VARCHAR(100) NOT NULL,

    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,

    configuration JSONB NOT NULL DEFAULT '{}'::JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (restaurant_id, feature_code)
);


CREATE INDEX idx_restaurant_features
    ON restaurant_features (
        restaurant_id,
        is_enabled
    );


-- =========================================
-- 8. FEATURE PERMISSIONS
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'features.read',
    'View feature configuration',
    'View restaurant feature configuration.',
    'features'
),
(
    'features.manage',
    'Manage feature configuration',
    'Manage restaurant operational feature configuration.',
    'features'
)
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 9. ROLE PERMISSIONS
-- =========================================

INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
-- Organization-wide access
('organization', 'owner', 'features.read'),
('organization', 'owner', 'features.manage'),

('organization', 'admin', 'features.read'),
('organization', 'admin', 'features.manage'),

-- Location access
('location', 'manager', 'features.read')

ON CONFLICT DO NOTHING;


-- =========================================
-- 10. END OF MIGRATION
-- =========================================
