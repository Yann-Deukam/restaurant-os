
-- =========================================
-- RESTAURANT OS
-- Migration 028: Operating Hours & Availability
-- =========================================

-- All operating times are interpreted using
-- the location's configured timezone.
--
-- Weekly schedules define normal opening hours.
-- Date exceptions override the weekly schedule.


-- =========================================
-- 1. Weekly operating hours
-- =========================================

CREATE TABLE location_operating_hours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    -- ISO weekday:
    -- 1 = Monday ... 7 = Sunday.
    day_of_week SMALLINT NOT NULL
        CHECK (day_of_week BETWEEN 1 AND 7),

    is_closed BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (location_id, day_of_week),

    UNIQUE (id, location_id)
);


CREATE INDEX idx_operating_hours_location
    ON location_operating_hours(location_id, day_of_week);


-- =========================================
-- 2. Weekly service periods
-- =========================================

-- An establishment can have multiple periods
-- on the same day.
--
-- Example:
-- Monday:
-- 11:00 - 15:00 (lunch)
-- 18:00 - 23:00 (dinner)
--
-- A period can also cross midnight.

CREATE TABLE location_service_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    operating_hours_id UUID NOT NULL,

    location_id UUID NOT NULL,

    name VARCHAR(100) NOT NULL,

    service_type VARCHAR(20) NOT NULL DEFAULT 'both'
        CHECK (
            service_type IN (
                'dine_in',
                'takeaway',
                'both'
            )
        ),

    opens_at TIME NOT NULL,

    closes_at TIME NOT NULL,

    ends_next_day BOOLEAN NOT NULL DEFAULT FALSE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    display_order SMALLINT NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (operating_hours_id, location_id)
        REFERENCES location_operating_hours(id, location_id)
        ON DELETE CASCADE,

    CHECK (opens_at <> closes_at),

    CHECK (
        (ends_next_day = TRUE AND closes_at < opens_at)
        OR
        (ends_next_day = FALSE AND closes_at > opens_at)
    )
);


CREATE INDEX idx_service_periods_operating_hours
    ON location_service_periods(operating_hours_id, display_order);


-- =========================================
-- 3. Exceptional opening days and closures
-- =========================================

-- These dates override the normal weekly schedule.
--
-- Examples:
-- - Public holidays
-- - Exceptional closures
-- - Special opening hours
-- - Temporary changes

CREATE TABLE location_schedule_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,

    location_id UUID NOT NULL,

    exception_date DATE NOT NULL,

    exception_type VARCHAR(20) NOT NULL
        CHECK (
            exception_type IN (
                'closed',
                'special_hours'
            )
        ),

    title VARCHAR(150) NOT NULL,

    description TEXT,

    created_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    UNIQUE (location_id, exception_date),

    UNIQUE (id, location_id)
);


CREATE INDEX idx_schedule_exceptions_location_date
    ON location_schedule_exceptions(location_id, exception_date);


-- =========================================
-- 4. Exceptional service periods
-- =========================================

-- Used only when exception_type = 'special_hours'.

CREATE TABLE location_exception_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    exception_id UUID NOT NULL,

    location_id UUID NOT NULL,

    name VARCHAR(100) NOT NULL,

    service_type VARCHAR(20) NOT NULL DEFAULT 'both'
        CHECK (
            service_type IN (
                'dine_in',
                'takeaway',
                'both'
            )
        ),

    opens_at TIME NOT NULL,

    closes_at TIME NOT NULL,

    ends_next_day BOOLEAN NOT NULL DEFAULT FALSE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    display_order SMALLINT NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (exception_id, location_id)
        REFERENCES location_schedule_exceptions(id, location_id)
        ON DELETE CASCADE,

    CHECK (opens_at <> closes_at),

    CHECK (
        (ends_next_day = TRUE AND closes_at < opens_at)
        OR
        (ends_next_day = FALSE AND closes_at > opens_at)
    )
);


CREATE INDEX idx_exception_periods_exception
    ON location_exception_periods(exception_id, display_order);


-- =========================================
-- 5. Schedule permissions
-- =========================================

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'schedule.read',
    'View operating hours',
    'View establishment opening hours and special closures.',
    'schedule'
),
(
    'schedule.manage',
    'Manage operating hours',
    'Create and update weekly schedules and exceptional hours.',
    'schedule'
)
ON CONFLICT (code) DO NOTHING;


INSERT INTO role_permissions (
    scope,
    role_code,
    permission_code
)
VALUES
    ('location', 'manager', 'schedule.read'),
    ('location', 'manager', 'schedule.manage'),
    ('location', 'cashier', 'schedule.read'),
    ('location', 'server', 'schedule.read'),
    ('location', 'kitchen', 'schedule.read')
ON CONFLICT DO NOTHING;


-- =========================================
-- 6. End of migration
-- =========================================
