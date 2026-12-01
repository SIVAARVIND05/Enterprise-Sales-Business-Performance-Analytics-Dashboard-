-- ============================================================================
-- Enterprise Sales Business Performance Analytics
-- File: 03_business_analysis_queries.sql
-- Purpose: Core SQL KPI queries for Executive, Product, Customer, and Regional reporting
-- ============================================================================

-- [Q1] Executive KPI Summary (Overall & By Year)
SELECT
    year,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS total_orders,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN customer_id END) AS active_customers,
    SUM(CASE WHEN is_recognized_sale = 1 THEN quantity ELSE 0 END) AS units_sold,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_revenue ELSE 0 END), 2) AS gross_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN discount_amount ELSE 0 END), 2) AS total_discounts,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit,
    ROUND(100.0 * SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END) /
          NULLIF(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 0), 2) AS profit_margin_pct,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END) /
          NULLIF(COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END), 0), 2) AS avg_order_value,
    ROUND(100.0 * COUNT(DISTINCT CASE WHEN order_status = 'Returned' THEN order_id END) /
          NULLIF(COUNT(DISTINCT order_id), 0), 2) AS return_rate_pct
FROM vw_sales_enriched
GROUP BY year
ORDER BY year;

-- [Q2] Monthly Revenue Trend with MoM Growth % and Rolling 3-Month Revenue
WITH monthly AS (
    SELECT
        year_month,
        year,
        month_num,
        COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS orders,
        ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
        ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit
    FROM vw_sales_enriched
    GROUP BY year_month, year, month_num
)
SELECT
    year_month,
    orders,
    net_revenue,
    gross_profit,
    ROUND(LAG(net_revenue) OVER (ORDER BY year_month), 2) AS prev_month_revenue,
    ROUND(100.0 * (net_revenue - LAG(net_revenue) OVER (ORDER BY year_month)) /
          NULLIF(LAG(net_revenue) OVER (ORDER BY year_month), 0), 2) AS mom_growth_pct,
    ROUND(AVG(net_revenue) OVER (ORDER BY year_month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS rolling_3m_avg_revenue
FROM monthly
ORDER BY year_month;

-- [Q3] Top 10 & Bottom 5 Products by Net Revenue & Margin Performance
WITH prod_perf AS (
    SELECT
        product_id,
        product_name,
        category,
        sub_category,
        SUM(CASE WHEN is_recognized_sale = 1 THEN quantity ELSE 0 END) AS units_sold,
        COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS order_count,
        ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
        ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit,
        ROUND(100.0 * SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END) /
              NULLIF(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 0), 2) AS margin_pct,
        ROUND(AVG(CASE WHEN is_recognized_sale = 1 THEN discount_pct END), 2) AS avg_discount_pct,
        ROUND(100.0 * SUM(CASE WHEN order_status = 'Returned' THEN 1 ELSE 0 END) / COUNT(*), 2) AS line_return_rate_pct
    FROM vw_sales_enriched
    GROUP BY product_id, product_name, category, sub_category
)
SELECT
    RANK() OVER (ORDER BY net_revenue DESC) AS revenue_rank,
    *
FROM prod_perf
ORDER BY net_revenue DESC;

-- [Q4] Category Performance Breakdown
SELECT
    category,
    COUNT(DISTINCT product_id) AS sku_count,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS orders,
    SUM(CASE WHEN is_recognized_sale = 1 THEN quantity ELSE 0 END) AS units_sold,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit,
    ROUND(100.0 * SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END) /
          NULLIF(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 0), 2) AS margin_pct,
    ROUND(100.0 * SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END) /
          (SELECT SUM(net_revenue) FROM vw_sales_enriched WHERE is_recognized_sale = 1), 2) AS revenue_share_pct
FROM vw_sales_enriched
GROUP BY category
ORDER BY net_revenue DESC;

-- [Q5] Customer Segment Performance & Purchasing Behavior
SELECT
    segment,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN customer_id END) AS active_customers,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS total_orders,
    ROUND(1.0 * COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) /
          NULLIF(COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN customer_id END), 0), 2) AS orders_per_customer,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END) /
          NULLIF(COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END), 0), 2) AS avg_order_value,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END) /
          NULLIF(COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN customer_id END), 0), 2) AS avg_customer_ltv,
    ROUND(AVG(CASE WHEN is_recognized_sale = 1 THEN discount_pct END), 2) AS avg_discount_pct
FROM vw_sales_enriched
GROUP BY segment
ORDER BY net_revenue DESC;

-- [Q6] RFM Customer Tier Distribution & Value Concentration
SELECT
    rfm_tier,
    COUNT(*) AS customer_count,
    ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM vw_customer_rfm), 2) AS customer_share_pct,
    ROUND(AVG(recency_days), 1) AS avg_recency_days,
    ROUND(AVG(order_frequency), 1) AS avg_orders,
    ROUND(SUM(total_monetary_value), 2) AS total_revenue,
    ROUND(100.0 * SUM(total_monetary_value) / (SELECT SUM(total_monetary_value) FROM vw_customer_rfm), 2) AS revenue_share_pct,
    ROUND(AVG(total_monetary_value), 2) AS avg_customer_revenue
FROM vw_customer_rfm
GROUP BY rfm_tier
ORDER BY total_revenue DESC;

-- [Q7] Top 10 Customers by Lifetime Net Revenue
SELECT
    customer_id,
    customer_name,
    segment,
    loyalty_tier,
    region_name,
    order_frequency,
    recency_days,
    total_monetary_value AS lifetime_revenue,
    total_profit AS lifetime_profit,
    rfm_tier
FROM vw_customer_rfm
ORDER BY total_monetary_value DESC
LIMIT 10;

-- [Q8] Regional Performance vs Sales Targets (Actual vs Target Variance & Attainment %)
WITH reg_actual AS (
    SELECT
        r.region_id,
        r.region_name,
        r.regional_director,
        COUNT(DISTINCT CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.order_id END) AS orders,
        COUNT(DISTINCT CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.customer_id END) AS customers,
        ROUND(SUM(CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.net_revenue ELSE 0 END), 2) AS actual_revenue,
        ROUND(SUM(CASE WHEN f.order_status IN ('Delivered', 'Shipped') THEN f.gross_profit ELSE 0 END), 2) AS actual_profit
    FROM dim_regions r
    LEFT JOIN fact_sales_orders f ON r.region_id = f.region_id
    GROUP BY r.region_id, r.region_name, r.regional_director
),
reg_target AS (
    SELECT
        region_id,
        ROUND(SUM(target_revenue), 2) AS target_revenue,
        ROUND(SUM(target_profit), 2) AS target_profit
    FROM fact_sales_targets
    GROUP BY region_id
)
SELECT
    a.region_name,
    a.regional_director,
    a.orders,
    a.customers,
    a.actual_revenue,
    t.target_revenue,
    ROUND(a.actual_revenue - t.target_revenue, 2) AS revenue_variance,
    ROUND(100.0 * a.actual_revenue / NULLIF(t.target_revenue, 0), 2) AS target_attainment_pct,
    a.actual_profit,
    ROUND(100.0 * a.actual_profit / NULLIF(a.actual_revenue, 0), 2) AS margin_pct
FROM reg_actual a
JOIN reg_target t ON a.region_id = t.region_id
ORDER BY a.actual_revenue DESC;

-- [Q9] Sales Channel Performance & Fulfillment Speed
SELECT
    sales_channel,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS orders,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit,
    ROUND(100.0 * SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END) /
          NULLIF(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 0), 2) AS margin_pct,
    ROUND(AVG(CASE WHEN is_recognized_sale = 1 THEN fulfillment_days END), 2) AS avg_fulfillment_days,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END) /
          NULLIF(COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END), 0), 2) AS avg_order_value
FROM vw_sales_enriched
GROUP BY sales_channel
ORDER BY net_revenue DESC;

-- [Q10] Discount Band Impact on Margin & Order Volume
SELECT
    CASE
        WHEN discount_pct = 0 THEN '0% (Full Price)'
        WHEN discount_pct <= 10 THEN '1-10% (Standard)'
        WHEN discount_pct <= 15 THEN '11-15% (Promotional)'
        ELSE '16%+ (Deep Discount)'
    END AS discount_band,
    COUNT(*) AS order_lines,
    ROUND(SUM(net_revenue), 2) AS net_revenue,
    ROUND(SUM(gross_profit), 2) AS gross_profit,
    ROUND(100.0 * SUM(gross_profit) / NULLIF(SUM(net_revenue), 0), 2) AS margin_pct
FROM vw_sales_enriched
WHERE is_recognized_sale = 1
GROUP BY discount_band
ORDER BY MIN(discount_pct);
