
-- =========================================
-- RESTAURANT OS
-- Migration 025: Notifications
-- =========================================

-- 1. Notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE CASCADE,

    location_id UUID,

    recipient_user_id VARCHAR(255) NOT NULL,

    actor_type VARCHAR(20) NOT NULL DEFAULT 'system'
        CHECK (
            actor_type IN (
                'user',
                'customer',
                'system',
                'integration'
            )
        ),

    actor_user_id VARCHAR(255),

    notification_type VARCHAR(100) NOT NULL,

    title VARCHAR(200) NOT NULL,
    body TEXT,

    data JSONB NOT NULL DEFAULT '{}'::JSONB,

    read_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_notifications_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_notification_actor
        CHECK (
            actor_type <> 'user'
            OR actor_user_id IS NOT NULL
        ),

    CONSTRAINT chk_notification_recipient
        CHECK (
            LENGTH(TRIM(recipient_user_id)) > 0
        )
);


-- 2. Notification indexes

CREATE INDEX idx_notifications_user_inbox
    ON notifications(
        restaurant_id,
        recipient_user_id,
        created_at DESC
    );

CREATE INDEX idx_notifications_unread
    ON notifications(
        restaurant_id,
        recipient_user_id,
        created_at DESC
    )
    WHERE read_at IS NULL;

CREATE INDEX idx_notifications_location
    ON notifications(location_id, created_at DESC);


-- 3. Notification devices
-- Stores push notification tokens for staff devices.

CREATE TABLE notification_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL
        REFERENCES restaurants(id) ON DELETE CASCADE,

    user_id VARCHAR(255) NOT NULL,

    device_identifier VARCHAR(255) NOT NULL,

    push_token TEXT NOT NULL,

    provider VARCHAR(30) NOT NULL DEFAULT 'expo'
        CHECK (
            provider IN (
                'expo',
                'fcm',
                'apns'
            )
        ),

    platform VARCHAR(20)
        CHECK (
            platform IN (
                'ios',
                'android',
                'web'
            )
        ),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    last_used_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_notification_device
        UNIQUE (restaurant_id, user_id, device_identifier),

    CONSTRAINT chk_notification_device_user
        CHECK (LENGTH(TRIM(user_id)) > 0),

    CONSTRAINT chk_notification_device_identifier
        CHECK (LENGTH(TRIM(device_identifier)) > 0),

    CONSTRAINT chk_notification_push_token
        CHECK (LENGTH(TRIM(push_token)) > 0)
);


-- 4. Notification device indexes

CREATE INDEX idx_notification_devices_user
    ON notification_devices(restaurant_id, user_id);

CREATE INDEX idx_notification_devices_active
    ON notification_devices(restaurant_id, is_active)
    WHERE is_active = TRUE;


-- 5. Permissions

INSERT INTO permissions (
    code,
    name,
    description,
    category
)
VALUES
(
    'notifications.read',
    'Read notifications',
    'View notifications received by the user.',
    'notifications'
),
(
    'notifications.manage',
    'Manage notifications',
    'Manage notification settings and devices.',
    'notifications'
)
ON CONFLICT (code) DO NOTHING;


-- 6. Role permissions

INSERT INTO role_permissions (scope, role_code, permission_code)
VALUES
    -- Organization scope
    ('organization', 'owner', 'notifications.read'),
    ('organization', 'admin', 'notifications.read'),
    ('organization', 'owner', 'notifications.manage'),
    ('organization', 'admin', 'notifications.manage'),

    -- Location scope
    ('location', 'manager', 'notifications.read'),
    ('location', 'cashier', 'notifications.read'),
    ('location', 'server', 'notifications.read'),
    ('location', 'kitchen', 'notifications.read'),
    ('location', 'manager', 'notifications.manage')
ON CONFLICT DO NOTHING;
