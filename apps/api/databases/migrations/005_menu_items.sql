
-- =========================================
-- RESTAURANT OS
-- Migration 005: Menu items
-- =========================================

CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    category_id UUID NOT NULL,

    name VARCHAR(150) NOT NULL,
    description TEXT,

    image_url TEXT,

    price BIGINT NOT NULL
        CHECK (price >= 0),

    currency CHAR(3) NOT NULL DEFAULT 'XAF'
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    preparation_time_minutes SMALLINT
        CHECK (
            preparation_time_minutes IS NULL
            OR preparation_time_minutes >= 0
        ),

    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    display_order INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_menu_item_category
        FOREIGN KEY (category_id, restaurant_id)
        REFERENCES menu_categories(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (id, restaurant_id)
);


CREATE INDEX idx_menu_items_category
    ON menu_items(category_id, display_order);

CREATE INDEX idx_menu_items_restaurant
    ON menu_items(restaurant_id);
