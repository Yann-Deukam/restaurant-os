
-- =========================================
-- RESTAURANT OS
-- Migration 007: Location menu availability
-- =========================================

CREATE TABLE location_menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,
    menu_item_id UUID NOT NULL,

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    custom_price BIGINT
        CHECK (
            custom_price IS NULL
            OR custom_price >= 0
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (menu_item_id, restaurant_id)
        REFERENCES menu_items(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (location_id, menu_item_id),

    UNIQUE (id, restaurant_id)
);


CREATE INDEX idx_location_menu_items_location
    ON location_menu_items(location_id);

CREATE INDEX idx_location_menu_items_item
    ON location_menu_items(menu_item_id);
