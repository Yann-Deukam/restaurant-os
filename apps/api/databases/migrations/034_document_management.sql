
-- =========================================
-- RESTAURANT OS
-- Migration 034: Document Management
-- =========================================


-- =========================================
-- 1. GENERATED DOCUMENTS
-- =========================================

CREATE TABLE generated_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID,

    media_asset_id UUID NOT NULL,

    document_type VARCHAR(30) NOT NULL
        CHECK (
            document_type IN (
                'invoice',
                'payment_receipt',
                'order_receipt',
                'reservation_confirmation',
                'daily_report',
                'other'
            )
        ),

    document_number VARCHAR(100),

    entity_type VARCHAR(30) NOT NULL
        CHECK (
            entity_type IN (
                'invoice',
                'payment',
                'order',
                'reservation',
                'report',
                'other'
            )
        ),

    entity_id UUID,

    language VARCHAR(2) NOT NULL DEFAULT 'fr'
        CHECK (language IN ('fr', 'en')),

    generated_by VARCHAR(255),

    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ,

    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_generated_document_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_generated_document_media
        FOREIGN KEY (media_asset_id, restaurant_id)
        REFERENCES media_assets(id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_generated_document_id_restaurant
        UNIQUE (id, restaurant_id),

    CONSTRAINT chk_generated_document_expiration
        CHECK (
            expires_at IS NULL
            OR expires_at > generated_at
        )
);


CREATE INDEX idx_generated_documents_restaurant
    ON generated_documents (
        restaurant_id,
        generated_at DESC
    );

CREATE INDEX idx_generated_documents_entity
    ON generated_documents (
        entity_type,
        entity_id
    );

CREATE INDEX idx_generated_documents_media
    ON generated_documents (media_asset_id);


-- =========================================
-- 2. DOCUMENT NUMBER SEQUENCES
-- =========================================

CREATE TABLE document_sequences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    location_id UUID,

    document_type VARCHAR(30) NOT NULL,

    prefix VARCHAR(30) NOT NULL DEFAULT '',

    current_value BIGINT NOT NULL DEFAULT 0
        CHECK (current_value >= 0),

    padding_length SMALLINT NOT NULL DEFAULT 6
        CHECK (padding_length BETWEEN 1 AND 18),

    reset_period VARCHAR(20) NOT NULL DEFAULT 'never'
        CHECK (
            reset_period IN (
                'never',
                'yearly',
                'monthly'
            )
        ),

    last_reset_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_document_sequence_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_document_sequence_scope
        UNIQUE NULLS NOT DISTINCT (
            restaurant_id,
            location_id,
            document_type
        )
);


CREATE INDEX idx_document_sequences_restaurant
    ON document_sequences (restaurant_id);


-- =========================================
-- 3. DOCUMENT ACCESS HISTORY
-- =========================================

CREATE TABLE document_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    document_id UUID NOT NULL,

    restaurant_id UUID NOT NULL,

    accessed_by VARCHAR(255),

    access_type VARCHAR(20) NOT NULL
        CHECK (
            access_type IN (
                'view',
                'download',
                'share',
                'print'
            )
        ),

    accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    CONSTRAINT fk_document_access_document
        FOREIGN KEY (document_id, restaurant_id)
        REFERENCES generated_documents(id, restaurant_id)
        ON DELETE RESTRICT
);


CREATE INDEX idx_document_access_logs_document
    ON document_access_logs (
        document_id,
        accessed_at DESC
    );

CREATE INDEX idx_document_access_logs_restaurant
    ON document_access_logs (
        restaurant_id,
        accessed_at DESC
    );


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
    'documents.read',
    'View documents',
    'View and download generated documents.',
    'documents'
),
(
    'documents.manage',
    'Manage documents',
    'Generate and manage restaurant documents.',
    'documents'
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
('organization', 'owner', 'documents.read'),
('organization', 'owner', 'documents.manage'),
('organization', 'admin', 'documents.read'),
('organization', 'admin', 'documents.manage'),

-- Location access
('location', 'manager', 'documents.read'),
('location', 'manager', 'documents.manage'),

('location', 'cashier', 'documents.read'),
('location', 'cashier', 'documents.manage'),

('location', 'server', 'documents.read')

ON CONFLICT DO NOTHING;


-- =========================================
-- 6. END OF MIGRATION
-- =========================================
