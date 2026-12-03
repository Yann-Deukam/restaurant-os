
-- =========================================
-- RESTAURANT OS
-- Migration 004: Menu categories
-- =========================================

CREATE TABLE menu_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,
    description TEXT,

    image_url TEXT,

    display_order INTEGER NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, restaurant_id)
);


CREATE INDEX idx_menu_categories_restaurant
    ON menu_categories(restaurant_id, display_order);
