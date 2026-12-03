
-- =========================================
-- RESTAURANT OS
-- Migration 016: Payments
-- =========================================

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    invoice_id UUID NOT NULL,

    -- MVP payment methods.
    payment_method VARCHAR(20) NOT NULL
        CHECK (
            payment_method IN (
                'cash',
                'mtn_momo',
                'orange_money',
                'card'
            )
        ),

    -- Amount in the smallest unit of the invoice currency.
    amount BIGINT NOT NULL
        CHECK (amount > 0),

    currency CHAR(3) NOT NULL
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'confirmed',
                'failed',
                'cancelled',
                'refunded'
            )
        ),

    provider_reference VARCHAR(255),
    provider_name VARCHAR(100),

    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    recorded_by VARCHAR(255),
    confirmed_by VARCHAR(255),

    paid_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Payment currency must match invoice currency.
    CONSTRAINT fk_payment_invoice_currency
        FOREIGN KEY (invoice_id, currency)
        REFERENCES invoices(id, currency)
        ON DELETE RESTRICT,

    CHECK (
        (
            status = 'confirmed'
            AND confirmed_at IS NOT NULL
        )
        OR
        (
            status <> 'confirmed'
            AND confirmed_at IS NULL
        )
    ),

    CHECK (
        provider_reference IS NULL
        OR provider_name IS NOT NULL
    )
);


-- Prevent duplicate provider references.
CREATE UNIQUE INDEX idx_unique_provider_payment_reference
    ON payments(provider_name, provider_reference)
    WHERE provider_name IS NOT NULL
    AND provider_reference IS NOT NULL;


-- Indexes
CREATE INDEX idx_payments_invoice
    ON payments(invoice_id, created_at);

CREATE INDEX idx_payments_status
    ON payments(status);

CREATE INDEX idx_payments_method
    ON payments(payment_method);

CREATE INDEX idx_payments_created_at
    ON payments(created_at);
