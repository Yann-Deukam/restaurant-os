
-- =========================================
-- RESTAURANT OS
-- Migration 036: Restaurant Menus
-- =========================================

CREATE TABLE restaurant_menus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL UNIQUE,

    is_published BOOLEAN NOT NULL DEFAULT FALSE,

    published_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT restaurant_menus_restaurant_id_fkey
        FOREIGN KEY (restaurant_id)
        REFERENCES restaurants(id)
        ON DELETE RESTRICT
);

COMMENT ON TABLE restaurant_menus IS
'Publication settings for each restaurant digital menu';
