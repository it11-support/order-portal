BEGIN;

CREATE TABLE inquiries (
    id BIGSERIAL PRIMARY KEY,
    inquiry_number VARCHAR(30) NOT NULL UNIQUE,

    user_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,
    sales_person_id BIGINT,

    notes TEXT NOT NULL,
    sales_notes TEXT,

    status VARCHAR(20) NOT NULL DEFAULT 'pending',

    responded_by BIGINT,
    responded_at TIMESTAMP,

    closed_at TIMESTAMP,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT inquiries_status_check
        CHECK (
            status IN (
                'pending',
                'responded',
                'closed',
                'cancelled'
            )
        ),

    CONSTRAINT inquiries_customer_fk
        FOREIGN KEY (customer_id)
        REFERENCES customers(id)
);

CREATE TABLE inquiry_items (
    id BIGSERIAL PRIMARY KEY,

    inquiry_id BIGINT NOT NULL
        REFERENCES inquiries(id) ON DELETE CASCADE,

    item_code VARCHAR(50) NOT NULL,
    item_name VARCHAR(255) NOT NULL,

    quantity NUMERIC(19,6),
    unit VARCHAR(30),

    current_price NUMERIC(19,6),
    requested_price NUMERIC(19,6),
    offered_price NUMERIC(19,6),

    notes TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT inquiry_items_quantity_check
        CHECK (quantity IS NULL OR quantity > 0),

    CONSTRAINT inquiry_items_price_check
        CHECK (
            (current_price IS NULL OR current_price >= 0)
            AND
            (requested_price IS NULL OR requested_price >= 0)
            AND
            (offered_price IS NULL OR offered_price >= 0)
        )
);

CREATE INDEX idx_inquiries_user
    ON inquiries(user_id, created_at DESC);

CREATE INDEX idx_inquiries_customer
    ON inquiries(customer_id, created_at DESC);

CREATE INDEX idx_inquiries_sales
    ON inquiries(sales_person_id, status, created_at DESC);

CREATE INDEX idx_inquiries_status
    ON inquiries(status, created_at DESC);

CREATE INDEX idx_inquiry_items_inquiry
    ON inquiry_items(inquiry_id);

CREATE INDEX idx_inquiry_items_item_code
    ON inquiry_items(item_code);

COMMIT;