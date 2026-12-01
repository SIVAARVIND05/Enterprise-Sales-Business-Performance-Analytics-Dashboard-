-- ============================================================================
-- Enterprise Sales Business Performance Analytics
-- File: 01_schema.sql
-- Purpose: Star Schema DDL (Dimensions, Fact Tables, Constraints & Indexes)
-- Compatible with SQLite / PostgreSQL (standard ANSI SQL types)
-- ============================================================================

DROP TABLE IF EXISTS fact_sales_orders;
DROP TABLE IF EXISTS fact_sales_targets;
DROP TABLE IF EXISTS dim_customers;
DROP TABLE IF EXISTS dim_products;
DROP TABLE IF EXISTS dim_regions;
DROP TABLE IF EXISTS dim_date;

CREATE TABLE dim_regions (
    region_id         TEXT PRIMARY KEY,
    region_name       TEXT NOT NULL,
    sub_region        TEXT NOT NULL,
    country           TEXT NOT NULL,
    currency          TEXT NOT NULL,
    regional_director TEXT NOT NULL
);

CREATE TABLE dim_date (
    date_key       INTEGER PRIMARY KEY,
    full_date      TEXT NOT NULL UNIQUE,
    year           INTEGER NOT NULL,
    quarter        INTEGER NOT NULL,
    quarter_label  TEXT NOT NULL,
    month_num      INTEGER NOT NULL,
    month_name     TEXT NOT NULL,
    year_month     TEXT NOT NULL,
    week_num       INTEGER NOT NULL,
    day_of_week    TEXT NOT NULL,
    is_weekend     INTEGER NOT NULL,
    fiscal_year    TEXT NOT NULL,
    fiscal_quarter TEXT NOT NULL
);

CREATE TABLE dim_products (
    product_id          TEXT PRIMARY KEY,
    product_name        TEXT NOT NULL,
    category            TEXT NOT NULL,
    sub_category        TEXT NOT NULL,
    brand               TEXT NOT NULL,
    unit_cost           REAL NOT NULL CHECK (unit_cost >= 0),
    unit_price          REAL NOT NULL CHECK (unit_price > 0),
    standard_margin_pct REAL NOT NULL
);

CREATE TABLE dim_customers (
    customer_id     TEXT PRIMARY KEY,
    customer_name   TEXT NOT NULL,
    segment         TEXT NOT NULL,
    loyalty_tier    TEXT NOT NULL,
    region_id       TEXT NOT NULL REFERENCES dim_regions(region_id),
    city            TEXT NOT NULL,
    state           TEXT NOT NULL,
    signup_date     TEXT NOT NULL,
    account_manager TEXT NOT NULL
);

CREATE TABLE fact_sales_orders (
    order_line_id   TEXT PRIMARY KEY,
    order_id        TEXT NOT NULL,
    order_date      TEXT NOT NULL,
    date_key        INTEGER NOT NULL REFERENCES dim_date(date_key),
    ship_date       TEXT NOT NULL,
    customer_id     TEXT NOT NULL REFERENCES dim_customers(customer_id),
    product_id      TEXT NOT NULL REFERENCES dim_products(product_id),
    region_id       TEXT NOT NULL REFERENCES dim_regions(region_id),
    sales_channel   TEXT NOT NULL,
    order_status    TEXT NOT NULL,
    quantity        INTEGER NOT NULL CHECK (quantity > 0),
    unit_price      REAL NOT NULL,
    discount_pct    REAL NOT NULL CHECK (discount_pct >= 0 AND discount_pct <= 100),
    gross_revenue   REAL NOT NULL,
    discount_amount REAL NOT NULL,
    net_revenue     REAL NOT NULL,
    cogs            REAL NOT NULL,
    shipping_cost   REAL NOT NULL,
    gross_profit    REAL NOT NULL
);

CREATE TABLE fact_sales_targets (
    target_id      TEXT PRIMARY KEY,
    year_month     TEXT NOT NULL,
    region_id      TEXT NOT NULL REFERENCES dim_regions(region_id),
    category       TEXT NOT NULL,
    target_revenue REAL NOT NULL CHECK (target_revenue >= 0),
    target_profit  REAL NOT NULL
);

-- Analytical Indexes
CREATE INDEX idx_fact_orders_date     ON fact_sales_orders(date_key);
CREATE INDEX idx_fact_orders_customer ON fact_sales_orders(customer_id);
CREATE INDEX idx_fact_orders_product  ON fact_sales_orders(product_id);
CREATE INDEX idx_fact_orders_region   ON fact_sales_orders(region_id);
CREATE INDEX idx_fact_orders_status   ON fact_sales_orders(order_status);
CREATE INDEX idx_fact_targets_ym_reg  ON fact_sales_targets(year_month, region_id);
