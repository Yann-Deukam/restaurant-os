
-- =========================================
-- RESTAURANT OS
-- Migration 015: Invoices
-- =========================================

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    location_id UUID NOT NULL,

    -- An invoice concerns either a table session
    -- or one individual order.
    session_id UUID,
    order_id UUID,

    -- Technical internal number.
    -- Regulatory invoice numbering is configured separately.
    internal_number BIGINT GENERATED ALWAYS AS IDENTITY,

    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (
            status IN (
                'draft',
                'issued',
                'void'
            )
        ),

    currency CHAR(3) NOT NULL DEFAULT 'XAF'
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    subtotal BIGINT NOT NULL DEFAULT 0
        CHECK (subtotal >= 0),

    discount_total BIGINT NOT NULL DEFAULT 0
        CHECK (discount_total >= 0),

    service_charge_total BIGINT NOT NULL DEFAULT 0
        CHECK (service_charge_total >= 0),

    tax_total BIGINT NOT NULL DEFAULT 0
        CHECK (tax_total >= 0),

    total BIGINT NOT NULL DEFAULT 0
        CHECK (total >= 0),

    notes TEXT,

    issued_by VARCHAR(255),

    issued_at TIMESTAMPTZ,
    voided_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_invoice_location
        FOREIGN KEY (location_id, restaurant_id)
        REFERENCES locations(id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_invoice_session
        FOREIGN KEY (session_id, location_id)
        REFERENCES table_sessions(id, location_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_invoice_order
        FOREIGN KEY (order_id, location_id, restaurant_id)
        REFERENCES orders(id, location_id, restaurant_id)
        ON DELETE RESTRICT,

    CHECK (
        (
            session_id IS NOT NULL
            AND order_id IS NULL
        )
        OR
        (
            session_id IS NULL
            AND order_id IS NOT NULL
        )
    ),

    CHECK (
        (
            status = 'draft'
            AND issued_at IS NULL
            AND voided_at IS NULL
        )
        OR
        (
            status = 'issued'
            AND issued_at IS NOT NULL
            AND voided_at IS NULL
        )
        OR
        (
            status = 'void'
            AND voided_at IS NOT NULL
        )
    ),

    CHECK (
        issued_at IS NULL
        OR issued_at >= created_at
    ),

    CHECK (
        voided_at IS NULL
        OR voided_at >= created_at
    ),

    UNIQUE (id, location_id, restaurant_id),
    UNIQUE (id, currency),
    UNIQUE (location_id, internal_number)
);


-- One non-void invoice per table session.
CREATE UNIQUE INDEX idx_one_active_invoice_per_session
    ON invoices(session_id)
    WHERE session_id IS NOT NULL
    AND status <> 'void';


-- One non-void invoice per individual order.
CREATE UNIQUE INDEX idx_one_active_invoice_per_order
    ON invoices(order_id)
    WHERE order_id IS NOT NULL
    AND status <> 'void';


-- =========================================
-- INVOICE ITEMS
-- Snapshot of billed items
-- =========================================

CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    location_id UUID NOT NULL,

    invoice_id UUID NOT NULL,

    -- NULL for manual invoice lines not linked to an order item.
    source_order_item_id UUID,

    item_name VARCHAR(150) NOT NULL,
    description TEXT,

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    unit_price BIGINT NOT NULL
        CHECK (unit_price >= 0),

    discount_amount BIGINT NOT NULL DEFAULT 0
        CHECK (discount_amount >= 0),

    tax_amount BIGINT NOT NULL DEFAULT 0
        CHECK (tax_amount >= 0),

    total BIGINT NOT NULL
        CHECK (total >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_invoice_item_invoice
        FOREIGN KEY (invoice_id, location_id, restaurant_id)
        REFERENCES invoices(id, location_id, restaurant_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_invoice_item_source
        FOREIGN KEY (source_order_item_id, restaurant_id, location_id)
        REFERENCES order_items(id, restaurant_id, location_id)
        ON DELETE RESTRICT,

    UNIQUE (id, invoice_id)
);


-- Indexes
CREATE INDEX idx_invoices_location
    ON invoices(location_id, created_at);

CREATE INDEX idx_invoices_session
    ON invoices(session_id);

CREATE INDEX idx_invoices_order
    ON invoices(order_id);

CREATE INDEX idx_invoices_status
    ON invoices(location_id, status);

CREATE INDEX idx_invoice_items_invoice
    ON invoice_items(invoice_id);

CREATE INDEX idx_invoice_items_source
    ON invoice_items(source_order_item_id);
