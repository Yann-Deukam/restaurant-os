
-- =========================================
-- RESTAURANT OS
-- Migration 008: Menu schedules
-- =========================================

-- 1. Menu schedules
CREATE TABLE menu_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    -- NULL means the schedule applies to all locations.
    location_id UUID,

    name VARCHAR(100) NOT NULL,

    starts_at TIME NOT NULL,
    ends_at TIME NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (restaurant_id)
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CHECK (starts_at <> ends_at),

    UNIQUE (id, restaurant_id)
);


-- 2. Days when a schedule is active
CREATE TABLE menu_schedule_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    schedule_id UUID NOT NULL
        REFERENCES menu_schedules(id) ON DELETE CASCADE,

    -- ISO weekday: 1 = Monday, 7 = Sunday.
    day_of_week SMALLINT NOT NULL
        CHECK (day_of_week BETWEEN 1 AND 7),

    UNIQUE (schedule_id, day_of_week)
);


-- 3. Menu items included in a schedule
CREATE TABLE menu_schedule_items (
    schedule_id UUID NOT NULL,
    menu_item_id UUID NOT NULL,
    restaurant_id UUID NOT NULL,

    PRIMARY KEY (schedule_id, menu_item_id),

    FOREIGN KEY (schedule_id, restaurant_id)
        REFERENCES menu_schedules(id, restaurant_id)
        ON DELETE CASCADE,

    FOREIGN KEY (menu_item_id, restaurant_id)
        REFERENCES menu_items(id, restaurant_id)
        ON DELETE CASCADE
);


-- Indexes
CREATE INDEX idx_menu_schedules_restaurant
    ON menu_schedules(restaurant_id);

CREATE INDEX idx_menu_schedules_location
    ON menu_schedules(location_id);

CREATE INDEX idx_menu_schedule_days_schedule
    ON menu_schedule_days(schedule_id);

CREATE INDEX idx_menu_schedule_items_item
    ON menu_schedule_items(menu_item_id);
