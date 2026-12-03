
-- =========================================
-- RESTAURANT OS
-- Migration 013: Order item modifiers
-- =========================================

CREATE TABLE order_item_modifiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    location_id UUID NOT NULL,

    order_item_id UUID NOT NULL,

    -- Nullable for a custom option not linked to the catalog.
    modifier_id UUID,

    -- Snapshot of the selected modifier.
    modifier_name VARCHAR(100) NOT NULL,

    quantity SMALLINT NOT NULL DEFAULT 1
        CHECK (quantity > 0),

    unit_price BIGINT NOT NULL DEFAULT 0,

    total BIGINT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_order_item_modifier_item
        FOREIGN KEY (order_item_id, restaurant_id, location_id)
        REFERENCES order_items(id, restaurant_id, location_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_order_item_modifier_catalog
        FOREIGN KEY (modifier_id, restaurant_id)
        REFERENCES modifiers(id, restaurant_id)
        ON DELETE RESTRICT,

    CHECK (total = unit_price * quantity),

    CHECK (
        unit_price >= 0
        OR modifier_id IS NULL
    )
);


CREATE INDEX idx_order_item_modifiers_item
    ON order_item_modifiers(order_item_id);

CREATE INDEX idx_order_item_modifiers_modifier
    ON order_item_modifiers(modifier_id);
