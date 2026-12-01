-- ============================================================================
-- Enterprise Sales Business Performance Analytics
-- File: 04_data_quality_reconciliation.sql
-- Purpose: Comprehensive PK, FK, Duplicate, Null, Date, and Financial Math Audit
-- ============================================================================

-- 1. Primary Key Uniqueness Checks (Expect 0 duplicate keys)
SELECT 'PK_dim_regions_dups' AS check_name, COUNT(*) - COUNT(DISTINCT region_id) AS failure_count FROM dim_regions
UNION ALL
SELECT 'PK_dim_date_dups', COUNT(*) - COUNT(DISTINCT date_key) FROM dim_date
UNION ALL
SELECT 'PK_dim_products_dups', COUNT(*) - COUNT(DISTINCT product_id) FROM dim_products
UNION ALL
SELECT 'PK_dim_customers_dups', COUNT(*) - COUNT(DISTINCT customer_id) FROM dim_customers
UNION ALL
SELECT 'PK_fact_orders_line_dups', COUNT(*) - COUNT(DISTINCT order_line_id) FROM fact_sales_orders
UNION ALL
SELECT 'PK_fact_targets_dups', COUNT(*) - COUNT(DISTINCT target_id) FROM fact_sales_targets

-- 2. Business Duplicate Check (Same order_id + product_id appearing twice)
UNION ALL
SELECT 'DUP_order_product_pairs', COUNT(*) FROM (
    SELECT order_id, product_id, COUNT(*) AS cnt
    FROM fact_sales_orders
    GROUP BY order_id, product_id
    HAVING cnt > 1
)

-- 3. Foreign Key Integrity Checks (Expect 0 orphans)
UNION ALL
SELECT 'FK_orders_missing_date', COUNT(*) FROM fact_sales_orders f LEFT JOIN dim_date d ON f.date_key = d.date_key WHERE d.date_key IS NULL
UNION ALL
SELECT 'FK_orders_missing_customer', COUNT(*) FROM fact_sales_orders f LEFT JOIN dim_customers c ON f.customer_id = c.customer_id WHERE c.customer_id IS NULL
UNION ALL
SELECT 'FK_orders_missing_product', COUNT(*) FROM fact_sales_orders f LEFT JOIN dim_products p ON f.product_id = p.product_id WHERE p.product_id IS NULL
UNION ALL
SELECT 'FK_orders_missing_region', COUNT(*) FROM fact_sales_orders f LEFT JOIN dim_regions r ON f.region_id = r.region_id WHERE r.region_id IS NULL
UNION ALL
SELECT 'FK_customers_missing_region', COUNT(*) FROM dim_customers c LEFT JOIN dim_regions r ON c.region_id = r.region_id WHERE r.region_id IS NULL
UNION ALL
SELECT 'FK_targets_missing_region', COUNT(*) FROM fact_sales_targets t LEFT JOIN dim_regions r ON t.region_id = r.region_id WHERE r.region_id IS NULL

-- 4. Null / Blank Critical Field Checks
UNION ALL
SELECT 'NULL_orders_critical_cols', COUNT(*) FROM fact_sales_orders
WHERE order_line_id IS NULL OR order_id IS NULL OR order_date IS NULL OR ship_date IS NULL
   OR customer_id IS NULL OR product_id IS NULL OR region_id IS NULL OR sales_channel IS NULL OR order_status IS NULL
UNION ALL
SELECT 'NULL_customers_critical_cols', COUNT(*) FROM dim_customers
WHERE customer_id IS NULL OR customer_name IS NULL OR segment IS NULL OR region_id IS NULL

-- 5. Date Relationship & Range Validation
UNION ALL
SELECT 'DATE_ship_before_order', COUNT(*) FROM fact_sales_orders WHERE ship_date < order_date
UNION ALL
SELECT 'DATE_order_before_signup', COUNT(*) FROM fact_sales_orders f JOIN dim_customers c ON f.customer_id = c.customer_id WHERE f.order_date < c.signup_date
UNION ALL
SELECT 'DATE_key_mismatch', COUNT(*) FROM fact_sales_orders f JOIN dim_date d ON f.date_key = d.date_key WHERE f.order_date <> d.full_date

-- 6. Financial Math & Margin Reconciliation
UNION ALL
SELECT 'MATH_gross_revenue_err', COUNT(*) FROM fact_sales_orders WHERE ABS(ROUND(quantity * unit_price, 2) - gross_revenue) > 0.02
UNION ALL
SELECT 'MATH_discount_amount_err', COUNT(*) FROM fact_sales_orders WHERE ABS(ROUND(gross_revenue * (discount_pct / 100.0), 2) - discount_amount) > 0.02
UNION ALL
SELECT 'MATH_net_revenue_err', COUNT(*) FROM fact_sales_orders WHERE ABS((gross_revenue - discount_amount) - net_revenue) > 0.02
UNION ALL
SELECT 'MATH_cogs_err', COUNT(*) FROM fact_sales_orders f JOIN dim_products p ON f.product_id = p.product_id WHERE ABS(ROUND(f.quantity * p.unit_cost, 2) - f.cogs) > 0.02
UNION ALL
SELECT 'MATH_gross_profit_err', COUNT(*) FROM fact_sales_orders WHERE ABS(ROUND(net_revenue - cogs - (CASE WHEN order_status = 'Cancelled' THEN 0 ELSE shipping_cost * 0.35 END), 2) - gross_profit) > 0.02;
