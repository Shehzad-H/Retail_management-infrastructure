ALTER TABLE product ADD COLUMN quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0);
ALTER TABLE product ADD COLUMN image_url VARCHAR(2048);

CREATE TABLE store_order (
    id UUID PRIMARY KEY,
    customer_key UUID NOT NULL,
    request_signature TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total NUMERIC(24, 2) NOT NULL DEFAULT 0
);

CREATE INDEX store_order_customer_idx ON store_order (customer_key, created_at DESC);

CREATE TABLE store_order_item (
    order_id UUID NOT NULL REFERENCES store_order(id),
    sku VARCHAR(7) NOT NULL,
    name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(20, 2) NOT NULL,
    PRIMARY KEY (order_id, sku)
);
