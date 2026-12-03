
-- =========================================
-- RESTAURANT OS
-- Migration 021: Subscriptions & Feature Access
-- =========================================


-- 1. Subscription plans
CREATE TABLE subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    code VARCHAR(50) NOT NULL UNIQUE,

    name VARCHAR(100) NOT NULL,

    description TEXT,

    is_public BOOLEAN NOT NULL DEFAULT TRUE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    display_order INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. Feature catalog
-- Features remain visible in the application,
-- even when the current plan does not include them.
CREATE TABLE features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    code VARCHAR(100) NOT NULL UNIQUE,

    name VARCHAR(150) NOT NULL,

    description TEXT,

    category VARCHAR(100),

    is_visible BOOLEAN NOT NULL DEFAULT TRUE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    display_order INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 3. Features included in each plan
CREATE TABLE plan_features (
    plan_id UUID NOT NULL
        REFERENCES subscription_plans(id) ON DELETE RESTRICT,

    feature_id UUID NOT NULL
        REFERENCES features(id) ON DELETE RESTRICT,

    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,

    -- Optional limits:
    -- e.g. {"max_locations": 2, "max_users": 5}
    limits JSONB NOT NULL DEFAULT '{}'::JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (plan_id, feature_id)
);


-- 4. Plan prices
-- A plan can have different prices depending on
-- currency and billing frequency.
CREATE TABLE plan_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id UUID NOT NULL
        REFERENCES subscription_plans(id) ON DELETE RESTRICT,

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    billing_interval VARCHAR(20) NOT NULL
        CHECK (
            billing_interval IN (
                'monthly',
                'yearly'
            )
        ),

    amount BIGINT NOT NULL
        CHECK (amount >= 0),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (plan_id, currency, billing_interval),

    -- Composite keys used to validate subscription pricing.
    UNIQUE (id, plan_id),
    UNIQUE (id, plan_id, currency, billing_interval)
);


-- 5. Restaurant subscriptions
CREATE TABLE restaurant_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE RESTRICT,

    plan_id UUID NOT NULL
        REFERENCES subscription_plans(id) ON DELETE RESTRICT,

    plan_price_id UUID NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'trialing'
        CHECK (
            status IN (
                'incomplete',
                'trialing',
                'active',
                'past_due',
                'suspended',
                'canceled',
                'expired'
            )
        ),

    -- Historical price snapshot.
    -- This value remains unchanged if the plan price changes later.
    price_amount BIGINT NOT NULL
        CHECK (price_amount >= 0),

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    billing_interval VARCHAR(20) NOT NULL
        CHECK (
            billing_interval IN (
                'monthly',
                'yearly'
            )
        ),

    trial_starts_at TIMESTAMPTZ,
    trial_ends_at TIMESTAMPTZ,

    current_period_starts_at TIMESTAMPTZ NOT NULL,
    current_period_ends_at TIMESTAMPTZ NOT NULL,

    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,

    canceled_at TIMESTAMPTZ,

    external_provider VARCHAR(100),

    external_subscription_reference VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- The selected price must belong to the selected plan,
    -- currency and billing interval.
    FOREIGN KEY (
        plan_price_id,
        plan_id,
        currency,
        billing_interval
    )
        REFERENCES plan_prices (
            id,
            plan_id,
            currency,
            billing_interval
        )
        ON DELETE RESTRICT,

    CHECK (
        current_period_ends_at > current_period_starts_at
    ),

    CHECK (
        (trial_starts_at IS NULL AND trial_ends_at IS NULL)
        OR
        (
            trial_starts_at IS NOT NULL
            AND trial_ends_at IS NOT NULL
            AND trial_ends_at > trial_starts_at
        )
    ),

    CHECK (
        status <> 'canceled'
        OR canceled_at IS NOT NULL
    ),

    UNIQUE (id, restaurant_id)
);


-- A restaurant can have only one current subscription.
CREATE UNIQUE INDEX idx_one_current_subscription_per_restaurant
    ON restaurant_subscriptions(restaurant_id)
    WHERE status IN (
        'trialing',
        'active',
        'past_due',
        'suspended'
    );


-- 6. Subscription history
CREATE TABLE subscription_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    subscription_id UUID NOT NULL
        REFERENCES restaurant_subscriptions(id) ON DELETE RESTRICT,

    event_type VARCHAR(100) NOT NULL,

    previous_status VARCHAR(20),

    new_status VARCHAR(20),

    description TEXT,

    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    performed_by VARCHAR(255),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Indexes
CREATE INDEX idx_plan_features_feature
    ON plan_features(feature_id);

CREATE INDEX idx_features_visibility
    ON features(is_visible, is_active, display_order);

CREATE INDEX idx_plan_prices_plan
    ON plan_prices(plan_id);

CREATE INDEX idx_subscriptions_restaurant
    ON restaurant_subscriptions(restaurant_id);

CREATE INDEX idx_subscriptions_status
    ON restaurant_subscriptions(status);

CREATE INDEX idx_subscriptions_period_end
    ON restaurant_subscriptions(current_period_ends_at);

CREATE INDEX idx_subscription_events_subscription
    ON subscription_events(subscription_id, created_at DESC);
