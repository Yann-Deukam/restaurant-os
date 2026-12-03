
-- =========================================
-- RESTAURANT OS
-- Migration 019: Expenses
-- =========================================

CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    location_id UUID NOT NULL
        REFERENCES locations(id) ON DELETE RESTRICT,

    expense_number BIGINT GENERATED ALWAYS AS IDENTITY,

    -- Expense classification
    category VARCHAR(100) NOT NULL,

    description TEXT NOT NULL,

    supplier_name VARCHAR(150),

    supplier_reference VARCHAR(150),

    -- Financial information
    amount BIGINT NOT NULL
        CHECK (amount > 0),

    currency CHAR(3) NOT NULL DEFAULT 'XAF'
        CHECK (currency IN ('XAF', 'XOF', 'EUR', 'USD')),

    -- Payment information
    payment_method VARCHAR(20)
        CHECK (
            payment_method IS NULL
            OR payment_method IN (
                'cash',
                'mtn_momo',
                'orange_money',
                'card'
            )
        ),

    payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
        CHECK (
            payment_status IN (
                'unpaid',
                'paid',
                'cancelled'
            )
        ),

    cash_register_session_id UUID
        REFERENCES cash_register_sessions(id) ON DELETE RESTRICT,

    paid_at TIMESTAMPTZ,

    -- Expense tracking
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,

    recorded_by VARCHAR(255) NOT NULL,

    approved_by VARCHAR(255),

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        (payment_status = 'paid'
            AND payment_method IS NOT NULL
            AND paid_at IS NOT NULL)
        OR
        (payment_status IN ('unpaid', 'cancelled')
            AND paid_at IS NULL)
    ),

    CHECK (
        payment_method IS NULL
        OR payment_method <> 'cash'
        OR cash_register_session_id IS NOT NULL
    )
);


-- Link a cash expense to its corresponding cash movement.
-- This prevents counting the same expense twice.
ALTER TABLE cash_movements
ADD COLUMN expense_id UUID
REFERENCES expenses(id) ON DELETE RESTRICT;


CREATE UNIQUE INDEX idx_unique_expense_cash_movement
    ON cash_movements(expense_id)
    WHERE expense_id IS NOT NULL;


CREATE INDEX idx_expenses_location_date
    ON expenses(location_id, expense_date);

CREATE INDEX idx_expenses_category
    ON expenses(location_id, category);

CREATE INDEX idx_expenses_payment_status
    ON expenses(location_id, payment_status);

CREATE INDEX idx_expenses_payment_method
    ON expenses(payment_method);

CREATE INDEX idx_expenses_cash_session
    ON expenses(cash_register_session_id);
