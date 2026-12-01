-- ============================================================================
-- Enterprise Sales Business Performance Analytics
-- File: 02_data_quality_and_views.sql
-- Purpose: Data integrity audit queries and reusable BI semantic views
-- ============================================================================

-- 1. Data Quality Audit View (returns 0 issue counts on a clean dataset)
DROP VIEW IF EXISTS vw_data_quality_audit;
CREATE VIEW vw_data_quality_audit AS
SELECT
    (SELECT COUNT(*) FROM fact_sales_orders) AS total_order_lines,
    (SELECT COUNT(DISTINCT order_id) FROM fact_sales_orders) AS total_distinct_orders,
    (SELECT COUNT(*) FROM fact_sales_orders WHERE net_revenue < 0 OR quantity <= 0) AS invalid_amount_or_qty,
    (SELECT COUNT(*) FROM fact_sales_orders WHERE ship_date < order_date) AS invalid_ship_dates,
    (SELECT COUNT(*) FROM fact_sales_orders o LEFT JOIN dim_customers c ON o.customer_id = c.customer_id WHERE c.customer_id IS NULL) AS orphan_customers,
    (SELECT COUNT(*) FROM fact_sales_orders o LEFT JOIN dim_products p ON o.product_id = p.product_id WHERE p.product_id IS NULL) AS orphan_products,
    (SELECT COUNT(*) FROM fact_sales_orders WHERE ABS((gross_revenue - discount_amount) - net_revenue) > 0.05) AS revenue_reconciliation_errors;

-- 2. Enriched Sales Analytical View (Completed / Active Revenue = Delivered + Shipped)
DROP VIEW IF EXISTS vw_sales_enriched;
CREATE VIEW vw_sales_enriched AS
SELECT
    f.order_line_id,
    f.order_id,
    f.order_date,
    f.ship_date,
    CAST(julianday(f.ship_date) - julianday(f.order_date) AS INTEGER) AS fulfillment_days,
    d.year,
    d.quarter,
    d.quarter_label,
    d.month_num,
    d.month_name,
    d.year_month,
    d.fiscal_year,
    d.fiscal_quarter,
    c.customer_id,
    c.customer_name,
    c.segment,
    c.loyalty_tier,
    c.city,
    c.account_manager,
    r.region_id,
    r.region_name,
    r.regional_director,
    p.product_id,
    p.product_name,
    p.category,
    p.sub_category,
    p.brand,
    f.sales_channel,
    f.order_status,
    CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN 1 ELSE 0 END AS is_recognized_sale,
    f.quantity,
    f.unit_price,
    f.discount_pct,
    f.gross_revenue,
    f.discount_amount,
    f.net_revenue,
    f.cogs,
    f.shipping_cost,
    f.gross_profit
FROM fact_sales_orders f
JOIN dim_date d      ON f.date_key = d.date_key
JOIN dim_customers c ON f.customer_id = c.customer_id
JOIN dim_products p  ON f.product_id = p.product_id
JOIN dim_regions r   ON f.region_id = r.region_id;

-- 3. Customer RFM (Recency, Frequency, Monetary) View
DROP VIEW IF EXISTS vw_customer_rfm;
CREATE VIEW vw_customer_rfm AS
WITH ref_date AS (
    SELECT MAX(order_date) AS max_date FROM fact_sales_orders
),
cust_agg AS (
    SELECT
        c.customer_id,
        c.customer_name,
        c.segment,
        c.loyalty_tier,
        r.region_name,
        COUNT(DISTINCT CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.order_id END) AS order_frequency,
        ROUND(COALESCE(SUM(CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.net_revenue ELSE 0 END), 0), 2) AS total_monetary_value,
        ROUND(COALESCE(SUM(CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.gross_profit ELSE 0 END), 0), 2) AS total_profit,
        MAX(CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.order_date END) AS last_order_date,
        CAST(julianday((SELECT max_date FROM ref_date)) - julianday(MAX(CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.order_date END)) AS INTEGER) AS recency_days
    FROM dim_customers c
    JOIN dim_regions r ON c.region_id = r.region_id
    LEFT JOIN fact_sales_orders f ON c.customer_id = f.customer_id
    GROUP BY c.customer_id, c.customer_name, c.segment, c.loyalty_tier, r.region_name
),
scored AS (
    SELECT
        *,
        NTILE(4) OVER (ORDER BY recency_days DESC) AS r_score,
        NTILE(4) OVER (ORDER BY order_frequency ASC) AS f_score,
        NTILE(4) OVER (ORDER BY total_monetary_value ASC) AS m_score
    FROM cust_agg
    WHERE order_frequency > 0
)
SELECT
    *,
    (r_score + f_score + m_score) AS rfm_total_score,
    CASE
        WHEN r_score >= 3 AND f_score >= 3 AND m_score >= 3 THEN 'Champions'
        WHEN f_score >= 3 AND m_score >= 2 THEN 'Loyal Accounts'
        WHEN r_score >= 3 AND m_score <= 2 THEN 'Promising / Recent'
        WHEN r_score <= 2 AND m_score >= 3 THEN 'At-Risk High Value'
        ELSE 'Needs Re-engagement'
    END AS rfm_tier
FROM scored;
