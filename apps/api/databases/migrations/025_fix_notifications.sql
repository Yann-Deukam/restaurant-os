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