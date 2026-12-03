
-- =========================================
-- RESTAURANT OS
-- Migration 017: Invoice Item Taxes
-- =========================================

CREATE TABLE invoice_item_taxes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    invoice_item_id UUID NOT NULL,

    tax_name VARCHAR(100) NOT NULL,

    tax_code VARCHAR(50),

    tax_type VARCHAR(30) NOT NULL
        CHECK (
            tax_type IN (
                'vat',
                'municipal_surcharge',
                'service_tax',
                'other'
            )
        ),

    country_code CHAR(2),

    -- Tax rate expressed in basis points.
    -- Example: 1925 = 19.25%.
    rate_basis_points INTEGER NOT NULL DEFAULT 0
        CHECK (rate_basis_points >= 0),

    taxable_amount BIGINT NOT NULL
        CHECK (taxable_amount >= 0),

    tax_amount BIGINT NOT NULL
        CHECK (tax_amount >= 0),

    is_included_in_price BOOLEAN NOT NULL DEFAULT FALSE,

    calculation_order SMALLINT NOT NULL DEFAULT 1
        CHECK (calculation_order > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_invoice_item_tax_item
        FOREIGN KEY (invoice_item_id)
        REFERENCES invoice_items(id)
        ON DELETE RESTRICT
);


-- =========================================
-- INDEXES
-- =========================================

CREATE INDEX idx_invoice_item_taxes_item
    ON invoice_item_taxes(invoice_item_id);

CREATE INDEX idx_invoice_item_taxes_type
    ON invoice_item_taxes(tax_type);

CREATE INDEX idx_invoice_item_taxes_country
    ON invoice_item_taxes(country_code);


-- =========================================
-- END OF MIGRATION
-- =========================================
