
-- =========================================
-- RESTAURANT OS
-- Migration 006: Menu modifiers
-- =========================================

-- 1. Modifier groups
CREATE TABLE modifier_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,

    selection_type VARCHAR(20) NOT NULL
        CHECK (selection_type IN ('single', 'multiple')),

    min_selections SMALLINT NOT NULL DEFAULT 0
        CHECK (min_selections >= 0),

    max_selections SMALLINT
        CHECK (
            max_selections IS NULL
            OR max_selections >= 1
        ),

    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, restaurant_id),

    CHECK (
        max_selections IS NULL
        OR min_selections <= max_selections
    ),

    CHECK (
        NOT is_required OR min_selections >= 1
    ),

    -- A single-selection group cannot require
    -- or allow more than one choice.
    CHECK (
        selection_type <> 'single'
        OR (
            min_selections <= 1
            AND (max_selections IS NULL OR max_selections = 1)
        )
    )
);


-- 2. Individual modifiers
CREATE TABLE modifiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    group_id UUID NOT NULL,
    restaurant_id UUID NOT NULL,

    name VARCHAR(100) NOT NULL,

    -- Can be positive (supplement), zero,
    -- or negative (price reduction).
    price_adjustment BIGINT NOT NULL DEFAULT 0,

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    display_order INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (group_id, restaurant_id)
        REFERENCES modifier_groups(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (id, restaurant_id)
);


-- 3. Attach modifier groups to menu items
CREATE TABLE menu_item_modifier_groups (
    menu_item_id UUID NOT NULL,
    modifier_group_id UUID NOT NULL,
    restaurant_id UUID NOT NULL,

    display_order INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (menu_item_id, modifier_group_id),

    FOREIGN KEY (menu_item_id, restaurant_id)
        REFERENCES menu_items(id, restaurant_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (modifier_group_id, restaurant_id)
        REFERENCES modifier_groups(id, restaurant_id)
        ON DELETE RESTRICT
);


-- Indexes
CREATE INDEX idx_modifiers_group
    ON modifiers(group_id);

CREATE INDEX idx_modifier_groups_restaurant
    ON modifier_groups(restaurant_id);

CREATE INDEX idx_menu_item_modifier_groups_group
    ON menu_item_modifier_groups(modifier_group_id);
