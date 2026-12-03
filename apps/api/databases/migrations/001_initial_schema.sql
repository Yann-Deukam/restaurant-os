
-- =========================================
-- RESTAURANT OS
-- Migration 001: Initial database structure
-- =========================================

-- 1. Organizations
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. Restaurants
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE RESTRICT,

    name VARCHAR(150) NOT NULL,
    slug VARCHAR(100) NOT NULL,

    default_currency CHAR(3) NOT NULL DEFAULT 'XAF'
        CHECK (default_currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    timezone VARCHAR(100) NOT NULL DEFAULT 'Africa/Douala',

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'suspended')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (organization_id, slug),
    UNIQUE (id, organization_id)
);


-- 3. Physical restaurant locations
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    organization_id UUID NOT NULL,

    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) NOT NULL,

    address TEXT,
    city VARCHAR(100),
    country_code CHAR(2) NOT NULL DEFAULT 'CM',

    timezone VARCHAR(100) NOT NULL DEFAULT 'Africa/Douala',

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Ensures the location belongs to a restaurant
    -- that itself belongs to this organization.
    FOREIGN KEY (restaurant_id, organization_id)
        REFERENCES restaurants(id, organization_id)
        ON DELETE RESTRICT,

    UNIQUE (restaurant_id, code),

    -- Composite keys used by later tenant-integrity constraints.
    UNIQUE (id, restaurant_id),
    UNIQUE (id, organization_id)
);


-- 4. Organization memberships
CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE RESTRICT,

    appwrite_user_id VARCHAR(255) NOT NULL,

    role VARCHAR(30) NOT NULL
        CHECK (role IN ('owner', 'admin')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (organization_id, appwrite_user_id),

    -- Allows later tables to enforce organization consistency.
    UNIQUE (id, organization_id)
);


-- Useful indexes
CREATE INDEX idx_restaurants_organization
    ON restaurants(organization_id);

CREATE INDEX idx_locations_restaurant
    ON locations(restaurant_id);

CREATE INDEX idx_locations_organization
    ON locations(organization_id);

CREATE INDEX idx_memberships_user
    ON memberships(appwrite_user_id);
