
-- =========================================
-- RESTAURANT OS
-- Migration 014: Order status history
-- =========================================

CREATE TABLE order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL,
    location_id UUID NOT NULL,

    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL
        CHECK (
            new_status IN (
                'pending',
                'confirmed',
                'preparing',
                'ready',
                'served',
                'cancelled'
            )
        ),

    changed_by VARCHAR(255),

    note TEXT,

    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_order_status_history_order
        FOREIGN KEY (order_id, location_id)
        REFERENCES orders(id, location_id)
        ON DELETE RESTRICT,

    CHECK (
        previous_status IS NULL
        OR previous_status IN (
            'pending',
            'confirmed',
            'preparing',
            'ready',
            'served',
            'cancelled'
        )
    ),

    CHECK (
        previous_status IS NULL
        OR previous_status <> new_status
    )
);


CREATE INDEX idx_order_status_history_order
    ON order_status_history(order_id, changed_at);

CREATE INDEX idx_order_status_history_location
    ON order_status_history(location_id, changed_at);
