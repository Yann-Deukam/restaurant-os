
-- =========================================
-- RESTAURANT OS
-- Migration 002: Location access control
-- =========================================

CREATE TABLE location_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL,

    membership_id UUID NOT NULL,
    location_id UUID NOT NULL,

    role VARCHAR(30) NOT NULL
        CHECK (
            role IN (
                'manager',
                'cashier',
                'server',
                'kitchen'
            )
        ),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- The membership and location must belong
    -- to the same organization.
    FOREIGN KEY (membership_id, organization_id)
        REFERENCES memberships(id, organization_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (location_id, organization_id)
        REFERENCES locations(id, organization_id)
        ON DELETE RESTRICT,

    UNIQUE (membership_id, location_id),

    -- Useful for future references and integrity checks.
    UNIQUE (id, organization_id)
);


CREATE INDEX idx_location_memberships_location
    ON location_memberships(location_id);

CREATE INDEX idx_location_memberships_membership
    ON location_memberships(membership_id);

CREATE INDEX idx_location_memberships_organization
    ON location_memberships(organization_id);
