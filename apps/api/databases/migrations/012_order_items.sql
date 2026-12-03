
-- =========================================
-- RESTAURANT OS
-- Migration 012: Order items
-- =========================================

CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    location_id UUID NOT NULL,
    order_id UUID NOT NULL,

    -- Nullable for custom items not linked to the menu.
    menu_item_id UUID,

    -- Snapshot: the name is preserved even if
    -- the menu item is renamed later.
    item_name VARCHAR(150) NOT NULL,

    quantity SMALLINT NOT NULL
        CHECK (quantity > 0),

    unit_price BIGINT NOT NULL
        CHECK (unit_price >= 0),

    discount_amount BIGINT NOT NULL DEFAULT 0
        CHECK (discount_amount >= 0),

    tax_amount BIGINT NOT NULL DEFAULT 0
        CHECK (tax_amount >= 0),

    total BIGINT NOT NULL
        CHECK (total >= 0),

    special_instructions TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- The order must belong to this restaurant and location.
    CONSTRAINT fk_order_item_order
        FOREIGN KEY (order_id, location_id, restaurant_id)
        REFERENCES orders(id, location_id, restaurant_id)
        ON DELETE RESTRICT,

    -- A linked menu item must belong to the same restaurant.
    CONSTRAINT fk_order_item_menu_item
        FOREIGN KEY (menu_item_id, restaurant_id)
        REFERENCES menu_items(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (id, restaurant_id, location_id)
);


CREATE INDEX idx_order_items_order
    ON order_items(order_id);

CREATE INDEX idx_order_items_menu_item
    ON order_items(menu_item_id);
