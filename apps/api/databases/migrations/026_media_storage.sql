
-- =========================================
-- RESTAURANT OS
-- Migration 026: Media & Storage
-- =========================================

-- Logical media metadata is stored in PostgreSQL.
-- Actual binary files are stored by external providers.
--
-- The API must interact with storage through
-- a provider-independent storage service.
--
-- Initial provider: Appwrite.
-- Future providers: Supabase, S3-compatible,
-- local filesystem or other supported storage.


-- =========================================
-- 1. Media assets
-- =========================================

-- Represents a logical file independently
-- from its physical storage location.

CREATE TABLE media_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID,

    original_filename VARCHAR(255) NOT NULL,

    content_type VARCHAR(150) NOT NULL,

    file_size BIGINT NOT NULL
        CHECK (file_size > 0),

    checksum_sha256 CHAR(64),

    media_type VARCHAR(30) NOT NULL
        CHECK (
            media_type IN (
                'image',
                'document',
                'video',
                'other'
            )
        ),

    purpose VARCHAR(50) NOT NULL
        CHECK (
            purpose IN (
                'menu_item',
                'menu_category',
                'order_item',
                'restaurant_logo',
                'restaurant_cover',
                'receipt',
                'document',
                'other'
            )
        ),

    -- Reference to the business object using this file.
    -- Examples: menu_item, order_item, restaurant.
    -- The API validates ownership and existence.
    owner_type VARCHAR(50),

    owner_id UUID,

    visibility VARCHAR(20) NOT NULL DEFAULT 'private'
        CHECK (
            visibility IN ('private', 'public')
        ),

    uploaded_by VARCHAR(255),

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (
            status IN (
                'active',
                'archived',
                'deleted'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    deleted_at TIMESTAMPTZ,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (id, restaurant_id),

    CHECK (
        (owner_type IS NULL AND owner_id IS NULL)
        OR
        (owner_type IS NOT NULL AND owner_id IS NOT NULL)
    ),

    CHECK (
        (status = 'deleted' AND deleted_at IS NOT NULL)
        OR
        (status <> 'deleted' AND deleted_at IS NULL)
    )
);


CREATE INDEX idx_media_assets_restaurant
    ON media_assets(restaurant_id, created_at DESC);

CREATE INDEX idx_media_assets_location
    ON media_assets(location_id);

CREATE INDEX idx_media_assets_owner
    ON media_assets(owner_type, owner_id);

CREATE INDEX idx_media_assets_purpose
    ON media_assets(restaurant_id, purpose);


-- =========================================
-- 2. Physical storage objects
-- =========================================

-- One logical asset can have multiple physical copies.
-- This allows migration between storage providers
-- without changing the asset ID used by the application.

CREATE TABLE media_storage_objects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    media_asset_id UUID NOT NULL,

    restaurant_id UUID NOT NULL,

    provider VARCHAR(30) NOT NULL
        CHECK (
            provider IN (
                'appwrite',
                'supabase',
                's3',
                'local'
            )
        ),

    bucket_name VARCHAR(150) NOT NULL,

    object_key TEXT NOT NULL,

    region VARCHAR(100),

    source_node_id UUID,

    status VARCHAR(20) NOT NULL DEFAULT 'available'
        CHECK (
            status IN (
                'available',
                'migrating',
                'unavailable',
                'deleted'
            )
        ),

    is_primary BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (media_asset_id, restaurant_id)
        REFERENCES media_assets(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (source_node_id, restaurant_id)
        REFERENCES sync_nodes(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (provider, bucket_name, object_key)
);


-- A logical asset can only have one primary
-- available storage object at a time.
CREATE UNIQUE INDEX idx_media_one_primary_object
    ON media_storage_objects(media_asset_id)
    WHERE is_primary = TRUE
    AND status = 'available';


CREATE INDEX idx_media_storage_asset
    ON media_storage_objects(media_asset_id);

CREATE INDEX idx_media_storage_provider
    ON media_storage_objects(provider, status);

CREATE INDEX idx_media_storage_node
    ON media_storage_objects(source_node_id);


-- =========================================
-- 3. Media permissions
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'media.read',
    'View media',
    'View images and documents belonging to the restaurant.',
    'media'
),
(
    'media.manage',
    'Manage media',
    'Upload, replace, archive and manage restaurant media.',
    'media'
)
ON CONFLICT (code) DO NOTHING;


INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'manager', 'media.read'),
    ('location', 'manager', 'media.manage'),
    ('location', 'cashier', 'media.read'),
    ('location', 'server', 'media.read'),
    ('location', 'kitchen', 'media.read')
ON CONFLICT DO NOTHING;


-- =========================================
-- 4. End of migration
-- =========================================
