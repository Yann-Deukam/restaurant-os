
-- =========================================
-- RESTAURANT OS
-- Migration 022: Roles & Permissions
-- =========================================

-- IMPORTANT:
-- Subscription entitlements determine which features
-- a restaurant can access.
--
-- Role permissions determine what an employee
-- is allowed to do within those features.
--
-- Effective access =
-- feature entitlement AND role permission.


-- 1. Permission catalogue
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    code VARCHAR(100) NOT NULL UNIQUE,

    name VARCHAR(150) NOT NULL,

    description TEXT,

    category VARCHAR(100) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. Permissions assigned to system roles
CREATE TABLE role_permissions (
    scope VARCHAR(20) NOT NULL
        CHECK (scope IN ('organization', 'location')),

    role_code VARCHAR(30) NOT NULL,

    permission_code VARCHAR(100) NOT NULL
        REFERENCES permissions(code) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (scope, role_code, permission_code),

    CHECK (
        (scope = 'organization'
            AND role_code IN ('owner', 'admin'))
        OR
        (scope = 'location'
            AND role_code IN (
                'manager',
                'cashier',
                'server',
                'kitchen'
            ))
    )
);


-- 3. Permission catalogue seed
INSERT INTO permissions (code, name, description, category)
VALUES

-- Organization management
('organization.read', 'View organization',
 'View organization information.', 'organization'),

('organization.update', 'Manage organization',
 'Update organization information and settings.', 'organization'),

('restaurants.read', 'View restaurants',
 'View restaurants belonging to the organization.', 'restaurants'),

('restaurants.manage', 'Manage restaurants',
 'Create, update and manage restaurants.', 'restaurants'),

('team.read', 'View team',
 'View organization members and their assignments.', 'team'),

('team.manage', 'Manage team',
 'Invite, update and deactivate team members.', 'team'),

('subscriptions.read', 'View subscription',
 'View subscription plan and billing information.', 'subscriptions'),

('subscriptions.manage', 'Manage subscription',
 'Change plan and manage subscription billing.', 'subscriptions'),

-- Location management
('locations.read', 'View locations',
 'View restaurant locations.', 'locations'),

('locations.manage', 'Manage locations',
 'Create, update and manage restaurant locations.', 'locations'),

('settings.read', 'View settings',
 'View restaurant and location settings.', 'settings'),

('settings.manage', 'Manage settings',
 'Update restaurant and location settings.', 'settings'),

('tables.read', 'View tables',
 'View dining tables and their status.', 'tables'),

('tables.manage', 'Manage tables',
 'Create, update and deactivate dining tables.', 'tables'),

-- Menu
('menu.read', 'View menu',
 'View menu categories, items and modifiers.', 'menu'),

('menu.manage', 'Manage menu',
 'Create, update and manage menu categories, items and modifiers.', 'menu'),

-- Orders and service
('orders.read', 'View orders',
 'View restaurant orders.', 'orders'),

('orders.create', 'Create orders',
 'Create customer or staff orders.', 'orders'),

('orders.update', 'Update orders',
 'Update order details and operational information.', 'orders'),

('orders.cancel', 'Cancel orders',
 'Cancel an order.', 'orders'),

('orders.update_status', 'Update order status',
 'Move orders through preparation and service statuses.', 'orders'),

('sessions.read', 'View table sessions',
 'View active and previous table sessions.', 'sessions'),

('sessions.manage', 'Manage table sessions',
 'Open, close and manage table sessions.', 'sessions'),

-- Kitchen
('kitchen.orders.read', 'View kitchen orders',
 'View orders sent to the kitchen.', 'kitchen'),

('kitchen.orders.update_status', 'Update kitchen order status',
 'Update preparation and readiness statuses.', 'kitchen'),

-- Invoices and payments
('invoices.read', 'View invoices',
 'View invoices and bills.', 'invoices'),

('invoices.manage', 'Manage invoices',
 'Create, issue and manage invoices.', 'invoices'),

('payments.read', 'View payments',
 'View recorded payments and payment status.', 'payments'),

('payments.record', 'Record payments',
 'Record cash and other payment transactions.', 'payments'),

('payments.confirm', 'Confirm payments',
 'Confirm or reject payments requiring manual verification.', 'payments'),

-- Customers and reservations
('customers.read', 'View customers',
 'View restaurant customer records.', 'customers'),

('customers.manage', 'Manage customers',
 'Create and update customer records.', 'customers'),

('reservations.read', 'View reservations',
 'View restaurant reservations.', 'reservations'),

('reservations.manage', 'Manage reservations',
 'Create, update and manage reservations.', 'reservations'),

-- Reports
('reports.read', 'View reports',
 'Access operational reports.', 'reports'),

-- Premium+ financial management
('cash_registers.manage', 'Manage cash registers',
 'Manage cash registers and cash sessions.', 'cash_management'),

('cash_movements.manage', 'Manage cash movements',
 'Record and manage cash inflows and outflows.', 'cash_management'),

('expenses.read', 'View expenses',
 'View restaurant expenses.', 'expenses'),

('expenses.manage', 'Manage expenses',
 'Create, update and approve restaurant expenses.', 'expenses'),

('profitability.read', 'View profitability',
 'Access profitability and financial performance reports.',
 'financial_reports')

ON CONFLICT (code) DO NOTHING;


-- 4. Organization role permissions

-- Owner: full organization-level control.
INSERT INTO role_permissions (scope, role_code, permission_code)
SELECT 'organization', 'owner', code
FROM permissions
WHERE code IN (
    'organization.read',
    'organization.update',
    'restaurants.read',
    'restaurants.manage',
    'team.read',
    'team.manage',
    'subscriptions.read',
    'subscriptions.manage'
)
ON CONFLICT DO NOTHING;


-- Admin: organization administration,
-- subscription ownership remains with the owner.
INSERT INTO role_permissions (scope, role_code, permission_code)
SELECT 'organization', 'admin', code
FROM permissions
WHERE code IN (
    'organization.read',
    'organization.update',
    'restaurants.read',
    'restaurants.manage',
    'team.read',
    'team.manage',
    'subscriptions.read'
)
ON CONFLICT DO NOTHING;


-- 5. Location role permissions

-- Manager: day-to-day operational management.
-- Premium+ permissions are deliberately excluded.
INSERT INTO role_permissions (scope, role_code, permission_code)
SELECT 'location', 'manager', code
FROM permissions
WHERE code IN (
    'locations.read',
    'locations.manage',
    'settings.read',
    'settings.manage',
    'tables.read',
    'tables.manage',
    'menu.read',
    'menu.manage',
    'orders.read',
    'orders.create',
    'orders.update',
    'orders.cancel',
    'orders.update_status',
    'sessions.read',
    'sessions.manage',
    'kitchen.orders.read',
    'kitchen.orders.update_status',
    'invoices.read',
    'invoices.manage',
    'payments.read',
    'payments.record',
    'payments.confirm',
    'customers.read',
    'customers.manage',
    'reservations.read',
    'reservations.manage',
    'reports.read'
)
ON CONFLICT DO NOTHING;


-- Cashier: handles bills and payments.
INSERT INTO role_permissions (scope, role_code, permission_code)
SELECT 'location', 'cashier', code
FROM permissions
WHERE code IN (
    'locations.read',
    'tables.read',
    'menu.read',
    'orders.read',
    'sessions.read',
    'sessions.manage',
    'invoices.read',
    'invoices.manage',
    'payments.read',
    'payments.record',
    'payments.confirm',
    'reservations.read'
)
ON CONFLICT DO NOTHING;


-- Server: handles tables and customer orders.
INSERT INTO role_permissions (scope, role_code, permission_code)
SELECT 'location', 'server', code
FROM permissions
WHERE code IN (
    'locations.read',
    'tables.read',
    'menu.read',
    'orders.read',
    'orders.create',
    'orders.update',
    'sessions.read',
    'invoices.read',
    'payments.read',
    'customers.read',
    'reservations.read',
    'reservations.manage'
)
ON CONFLICT DO NOTHING;


-- Kitchen: only sees and updates kitchen orders.
INSERT INTO role_permissions (scope, role_code, permission_code)
SELECT 'location', 'kitchen', code
FROM permissions
WHERE code IN (
    'locations.read',
    'kitchen.orders.read',
    'kitchen.orders.update_status'
)
ON CONFLICT DO NOTHING;


-- 6. Indexes
CREATE INDEX idx_role_permissions_permission
    ON role_permissions(permission_code);

CREATE INDEX idx_permissions_category
    ON permissions(category, code);
