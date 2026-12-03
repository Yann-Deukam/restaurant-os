
-- =========================================
-- RESTAURANT OS
-- Migration 027: Settings & Configuration
-- =========================================

-- Configuration hierarchy:
-- Organization -> Restaurant -> Location
--
-- More specific settings can override inherited
-- settings when the application resolves configuration.
--
-- Sensitive credentials and provider secrets must NOT
-- be stored in these settings tables.


-- =========================================
-- 1. Organization settings
-- =========================================

CREATE TABLE organization_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE RESTRICT,

    setting_key VARCHAR(100) NOT NULL,

    setting_value JSONB NOT NULL,

    updated_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (organization_id, setting_key),

    CHECK (setting_key ~ '^[a-z][a-z0-9_.-]*$'),

    CHECK (jsonb_typeof(setting_value) IN (
        'object', 'array', 'string', 'number', 'boolean', 'null'
    ))
);


CREATE INDEX idx_organization_settings_org
    ON organization_settings(organization_id);


-- =========================================
-- 2. Restaurant settings
-- =========================================

CREATE TABLE restaurant_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    setting_key VARCHAR(100) NOT NULL,

    setting_value JSONB NOT NULL,

    updated_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (restaurant_id, setting_key),

    CHECK (setting_key ~ '^[a-z][a-z0-9_.-]*$'),

    CHECK (jsonb_typeof(setting_value) IN (
        'object', 'array', 'string', 'number', 'boolean', 'null'
    ))
);


CREATE INDEX idx_restaurant_settings_restaurant
    ON restaurant_settings(restaurant_id);


-- =========================================
-- 3. Location settings
-- =========================================

CREATE TABLE location_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    setting_key VARCHAR(100) NOT NULL,

    setting_value JSONB NOT NULL,

    updated_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (location_id, setting_key),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CHECK (setting_key ~ '^[a-z][a-z0-9_.-]*$'),

    CHECK (jsonb_typeof(setting_value) IN (
        'object', 'array', 'string', 'number', 'boolean', 'null'
    ))
);


CREATE INDEX idx_location_settings_location
    ON location_settings(location_id);

CREATE INDEX idx_location_settings_restaurant
    ON location_settings(restaurant_id);


-- =========================================
-- 4. Restaurant business profiles
-- =========================================

-- Commercial and legal identity of a restaurant.
-- Fiscal configuration and tax rates are handled
-- separately by the financial/tax modules.

CREATE TABLE restaurant_business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL UNIQUE
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    legal_name VARCHAR(200),

    trade_name VARCHAR(200),

    registration_number VARCHAR(100),

    tax_identification_number VARCHAR(100),

    business_type VARCHAR(100),

    contact_email VARCHAR(255),

    contact_phone VARCHAR(50),

    website_url TEXT,

    address TEXT,

    city VARCHAR(100),

    region VARCHAR(100),

    country_code CHAR(2) NOT NULL DEFAULT 'CM',

    logo_media_id UUID,

    updated_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (logo_media_id, restaurant_id)
        REFERENCES media_assets(id, restaurant_id)
        ON DELETE RESTRICT
);


CREATE INDEX idx_business_profiles_country
    ON restaurant_business_profiles(country_code);


-- =========================================
-- 5. Configuration permissions
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'organization.settings.read',
    'View organization settings',
    'View organization-level configuration.',
    'settings'
),
(
    'organization.settings.manage',
    'Manage organization settings',
    'Update organization-level configuration.',
    'settings'
)
ON CONFLICT (code) DO NOTHING;


-- Organization owner permissions.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('organization', 'owner', 'organization.settings.read'),
    ('organization', 'owner', 'organization.settings.manage')
ON CONFLICT DO NOTHING;


-- Organization admin permissions.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('organization', 'admin', 'organization.settings.read'),
    ('organization', 'admin', 'organization.settings.manage')
ON CONFLICT DO NOTHING;


-- Location manager permissions.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'manager', 'settings.read'),
    ('location', 'manager', 'settings.manage')
ON CONFLICT DO NOTHING;


-- Other staff roles can read relevant settings.
INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'cashier', 'settings.read'),
    ('location', 'server', 'settings.read'),
    ('location', 'kitchen', 'settings.read')
ON CONFLICT DO NOTHING;


-- =========================================
-- 6. End of migration
-- =========================================
