# SQL Interview Questions & Answers (Project-Specific)

1. **How did you avoid double-counting order-level KPIs (Orders, AOV) when joining order lines?**  
   `fact_sales_orders` is at the `order_line_id` grain (11,250 lines across 5,343 orders). Summing line counts or counting `order_id` without `DISTINCT` inflates order volume when an order spans multiple SKUs or categories. In `03_business_analysis_queries.sql`, every order metric uses `COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END)` so AOV (`$17,071,410.70 / 5,011 = $3,406.79`) stays accurate.

2. **Explain how you calculated MoM Growth % and Rolling 3-Month Average Revenue in SQL.**  
   In `[Q2]`, a CTE first aggregates monthly `net_revenue` (`GROUP BY year_month`). Then `LAG(net_revenue) OVER (ORDER BY year_month)` retrieves the prior month, `NULLIF(..., 0)` prevents division-by-zero, and `AVG(net_revenue) OVER (ORDER BY year_month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` computes the 3-month moving average.

3. **How did you build the Customer RFM model in SQL?**  
   In `vw_customer_rfm` (`02_data_quality_and_views.sql`), `cust_agg` computes `recency_days` (`julianday(max_date) - julianday(MAX(order_date))`), `order_frequency` (`COUNT(DISTINCT order_id)`), and `total_monetary_value`. Next, `NTILE(4)` assigns 1–4 quartiles (ordering recency `DESC` so recent buyers score 4, frequency/monetary `ASC` so top buyers score 4), and a `CASE` statement maps combinations into `Champions`, `Loyal Accounts`, `At-Risk High Value`, `Promising / Recent`, and `Needs Re-engagement`.

4. **Why filter `order_status IN ('Delivered', 'Shipped')` inside `CASE` rather than a `WHERE` clause?**  
   In `[Q1]`, keeping `Returned` and `Cancelled` orders in the table scan allows computing both recognized revenue (`Delivered` + `Shipped`) and `return_rate_pct` (`Returned / All Orders = 4.66%`) in a single pass.

5. **What indexes did you create and why?**  
   `01_schema.sql` indexes `date_key`, `customer_id`, `product_id`, `region_id`, `order_status`, and `(year_month, region_id)` on `fact_sales_targets` to accelerate Star Schema joins, status filtering, and target-vs-actual aggregations.

6. **How did you validate financial math and referential integrity in SQL?**  
   `04_data_quality_reconciliation.sql` executes 23 automated checks covering PK uniqueness, business-key duplicates (`order_id, product_id`), FK left-join orphan checks, critical nulls, `ship_date >= order_date`, `order_date >= signup_date`, and line-level revenue/COGS/profit tolerances (`±$0.02`).
