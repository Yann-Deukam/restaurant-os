
-- =========================================
-- 031 - CUSTOMER FEEDBACK
-- Restaurant OS
-- =========================================

-- -----------------------------------------
-- 1. CUSTOMER FEEDBACK
-- -----------------------------------------

CREATE TABLE customer_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    location_id UUID NOT NULL,
    order_id UUID NOT NULL,

    customer_id UUID,

    feedback_type VARCHAR(20) NOT NULL
        CHECK (
            feedback_type IN (
                'review',
                'complaint',
                'suggestion'
            )
        ),

    rating SMALLINT,

    title VARCHAR(150),
    message TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'new'
        CHECK (
            status IN (
                'new',
                'in_review',
                'resolved',
                'dismissed'
            )
        ),

    staff_response TEXT,
    responded_by VARCHAR(255),
    responded_at TIMESTAMPTZ,

    internal_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (order_id, location_id)
        REFERENCES orders(id, location_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (customer_id, restaurant_id)
        REFERENCES customers(id, restaurant_id)
        ON DELETE RESTRICT,

    CHECK (
        rating IS NULL
        OR rating BETWEEN 1 AND 5
    ),

    CHECK (
        feedback_type <> 'review'
        OR rating IS NOT NULL
    ),

    CHECK (
        responded_at IS NOT NULL
        OR responded_by IS NULL
    )
);

CREATE INDEX idx_customer_feedback_restaurant
    ON customer_feedback (restaurant_id, created_at DESC);

CREATE INDEX idx_customer_feedback_location
    ON customer_feedback (location_id, status);

CREATE INDEX idx_customer_feedback_order
    ON customer_feedback (order_id);

CREATE INDEX idx_customer_feedback_customer
    ON customer_feedback (customer_id)
    WHERE customer_id IS NOT NULL;


-- -----------------------------------------
-- 2. FEEDBACK STATUS HISTORY
-- -----------------------------------------

CREATE TABLE customer_feedback_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    feedback_id UUID NOT NULL
        REFERENCES customer_feedback(id)
        ON DELETE RESTRICT,

    previous_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,

    changed_by VARCHAR(255),
    note TEXT,

    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        new_status IN (
            'new',
            'in_review',
            'resolved',
            'dismissed'
        )
    )
);

CREATE INDEX idx_feedback_history
    ON customer_feedback_history (
        feedback_id,
        changed_at DESC
    );


-- -----------------------------------------
-- 3. PERMISSIONS
-- -----------------------------------------

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'feedback.read',
    'View customer feedback',
    'View customer feedback and reviews.',
    'feedback'
),
(
    'feedback.manage',
    'Manage customer feedback',
    'Manage customer feedback and responses.',
    'feedback'
)
ON CONFLICT (code) DO NOTHING;


-- -----------------------------------------
-- 4. ROLE PERMISSIONS
-- -----------------------------------------

INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
-- Organization-wide access
('organization', 'owner', 'feedback.read'),
('organization', 'owner', 'feedback.manage'),
('organization', 'admin', 'feedback.read'),
('organization', 'admin', 'feedback.manage'),

-- Location access
('location', 'manager', 'feedback.read'),
('location', 'manager', 'feedback.manage'),
('location', 'cashier', 'feedback.read'),
('location', 'server', 'feedback.read')
ON CONFLICT DO NOTHING;
