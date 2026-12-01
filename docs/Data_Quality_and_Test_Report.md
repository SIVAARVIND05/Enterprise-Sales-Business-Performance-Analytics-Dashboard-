# Data Quality, Reconciliation & Test Report

**Database:** [`data/enterprise_sales.db`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/data/enterprise_sales.db)  
**Test Scripts:** [`sql/04_data_quality_reconciliation.sql`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/sql/04_data_quality_reconciliation.sql), [`scripts/test_dashboard_reconciliation.mjs`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/scripts/test_dashboard_reconciliation.mjs), [`scripts/verify_project.mjs`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/scripts/verify_project.mjs)

---

## 1. SQL Data Integrity Audit (23 / 23 Checks Passed)

| Category | Check Name | Scope | Failures | Status |
| :--- | :--- | :--- | ---: | :--- |
| Primary Key | `PK_dim_regions_dups` | 4 rows | 0 | PASS |
| Primary Key | `PK_dim_date_dups` | 1,065 rows | 0 | PASS |
| Primary Key | `PK_dim_products_dups` | 34 rows | 0 | PASS |
| Primary Key | `PK_dim_customers_dups` | 520 rows | 0 | PASS |
| Primary Key | `PK_fact_orders_line_dups` | 11,250 rows | 0 | PASS |
| Primary Key | `PK_fact_targets_dups` | 560 rows | 0 | PASS |
| Duplicates | `DUP_order_product_pairs` | 11,250 lines | 0 | PASS |
| Foreign Key | `FK_orders_missing_date` | `fact_sales_orders → dim_date` | 0 | PASS |
| Foreign Key | `FK_orders_missing_customer` | `fact_sales_orders → dim_customers` | 0 | PASS |
| Foreign Key | `FK_orders_missing_product` | `fact_sales_orders → dim_products` | 0 | PASS |
| Foreign Key | `FK_orders_missing_region` | `fact_sales_orders → dim_regions` | 0 | PASS |
| Foreign Key | `FK_customers_missing_region` | `dim_customers → dim_regions` | 0 | PASS |
| Foreign Key | `FK_targets_missing_region` | `fact_sales_targets → dim_regions` | 0 | PASS |
| Nulls | `NULL_orders_critical_cols` | 9 required columns | 0 | PASS |
| Nulls | `NULL_customers_critical_cols` | 4 required columns | 0 | PASS |
| Date Logic | `DATE_ship_before_order` | `ship_date >= order_date` | 0 | PASS |
| Date Logic | `DATE_order_before_signup` | `order_date >= signup_date` | 0 | PASS |
| Date Logic | `DATE_key_mismatch` | `date_key ↔ dim_date.full_date` | 0 | PASS |
| Financial Math | `MATH_gross_revenue_err` | `quantity * unit_price` (±$0.02) | 0 | PASS |
| Financial Math | `MATH_discount_amount_err` | `gross_revenue * discount_pct` (±$0.02) | 0 | PASS |
| Financial Math | `MATH_net_revenue_err` | `gross_revenue - discount_amount` (±$0.02) | 0 | PASS |
| Financial Math | `MATH_cogs_err` | `quantity * dim_products.unit_cost` (±$0.02) | 0 | PASS |
| Financial Math | `MATH_gross_profit_err` | `net_revenue - cogs - 0.35*shipping` (±$0.02) | 0 | PASS |

---

## 2. Cross-Platform Reconciliation (SQLite vs MS Excel vs Web Dashboard)

### Global Recognized Sales Totals (`Delivered` + `Shipped`)
| Metric | SQLite (`vw_sales_enriched`) | Excel (`Executive_KPIs` Cached & `SUMIFS`) | Web Dashboard (`dashboard/index.html`) | Variance |
| :--- | ---: | ---: | ---: | ---: |
| **Net Revenue** | \$17,071,410.70 | \$17,071,410.70 | \$17,071,410.70 | \$0.00 |
| **Gross Profit** | \$8,683,044.67 | \$8,683,044.67 | \$8,683,044.67 | \$0.00 |
| **Gross Margin %** | 50.86% | 50.86% | 50.86% | 0.00% |
| **Units Sold** | 39,365 | 39,365 | 39,365 | 0 |
| **Recognized Orders** | 5,011 | *(line-level ledger)* | 5,011 | 0 |
| **Active Customers** | 516 | *(RFM sheet: 516)* | 516 | 0 |

### Slicer Slice Reconciliation (`test_dashboard_reconciliation.mjs` + Headless Chrome DOM)
| Filter Slice | Orders (JS / SQL) | Active Custs (JS / SQL) | Net Revenue (JS / SQL) | Gross Profit (JS / SQL) | Status |
| :--- | :---: | :---: | ---: | ---: | :--- |
| **All Years / All Regions** | 5,011 / 5,011 | 516 / 516 | \$17,071,410.70 | \$8,683,044.67 | PASS |
| **2025 + APAC** *(also verified in Chrome DOM)* | 418 / 418 | 105 / 105 | \$1,573,902.73 | \$796,240.96 | PASS |
| **2026 + Enterprise + Cloud & Software** | 179 / 179 | 83 / 83 | \$667,165.86 | \$549,386.86 | PASS |
| **LATAM + Direct Sales** | 191 / 191 | 51 / 51 | \$725,140.76 | \$352,823.82 | PASS |

### Audit Fixes Applied During Verification
1. **Eliminated Cross-Category Order Double-Counting:** Replaced pre-aggregated category buckets in `dashboard_data.js` with compact dictionary-encoded line tuples so `COUNT(DISTINCT order_id)` and `COUNT(DISTINCT customer_id)` evaluate dynamically across all filter slices (`8,901` inflated bucket sum corrected to true `5,011` distinct orders).
2. **Aligned Customer Segment Active Count (`Q5`):** Updated `03_business_analysis_queries.sql` `[Q5]` to count only customers with recognized sales (`Mid-Market`: `169`), matching dashboard totals (`98 + 169 + 145 + 104 = 516`).
3. **Added Cached OpenXML Formula Values:** Populated `<v>` cached results on all formulas in `Enterprise_Sales_KPI_Workbook.xlsx` alongside `fullCalcOnLoad="1"`.
