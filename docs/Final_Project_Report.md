# Final Project Report — Enterprise Sales Business Performance Analytics Dashboard

## 1. Project Overview
This capstone analytics project delivers a production-style Business Intelligence suite for **NovaMart Enterprise Retail**, transforming 35 months of multi-channel sales and quota data (Jan 2024 – Nov 2026) into executive KPI reporting, SQL diagnostics, an MS Excel scorecard, Power BI semantic artifacts, and an interactive offline Web BI Dashboard.

## 2. Technical Architecture
1. **Data Engineering & Star Schema (`data/`, `scripts/generate_data.mjs`):**
   - Modeled 4 dimension tables (`dim_date`, `dim_regions`, `dim_products`, `dim_customers`) and 2 fact tables (`fact_sales_orders` with 11,250 lines / 5,343 orders, `fact_sales_targets` with 560 monthly quotas).
2. **SQL Analytics Engine (`sql/`, `scripts/run_sql_pipeline.mjs`):**
   - Loaded into SQLite (`data/enterprise_sales.db`) with foreign keys and 6 analytical indexes.
   - Built reusable semantic views (`vw_sales_enriched`, `vw_customer_rfm`) and 10 business queries (`Q1`–`Q10`) using CTEs, `LAG()`, `RANK()`, and `NTILE(4)` window functions.
3. **MS Excel Executive Workbook (`excel/Enterprise_Sales_KPI_Workbook.xlsx`):**
   - Generated a 6-sheet OpenXML workbook with live `SUMIFS`, `IFERROR`, `AVERAGE`, and `IF` formulas linked to the 11,250-row `Sales_Data` ledger, plus cached formula values.
4. **Power BI Semantic Layer (`powerbi/`):**
   - Authored Power Query (M) ETL scripts, 25+ DAX measures (including `TOTALYTD`, `SAMEPERIODLASTYEAR`, and `TREATAS` target bridging), corporate theme JSON, and a 4-page + drill-through build specification.
5. **Interactive Web BI Dashboard (`dashboard/index.html`):**
   - Built an offline, zero-dependency 4-tab dashboard with dynamic Year/Region/Segment/Category/Channel slicers, custom SVG charts, exact distinct order/customer calculations, and CSV export.

## 3. Verified Business Findings
- **Revenue & Growth:** \$17,071,410.70 recognized net revenue and \$8,683,044.67 gross profit (50.86% margin) across 5,011 orders and 516 active accounts. Net revenue expanded **+34.32% YoY** from 2024 (\$4.64M) to 2025 (\$6.23M), with 2026 Jan–Nov reaching \$6.20M.
- **Product Profitability Outliers:** `Cloud & Software` generates 46.55% of gross profit at an **82.26% margin**, while `Legacy BladeSwitch 24P (Clearance)` loses money (**-8.61% margin**, -\$11,965.04 profit) and `Budget Task Chair Classic` suffers a **12.50% return rate**.
- **Discount Elasticity:** Full-price lines earn **54.61%** margin; `16%+` discounts erode margin by **12.34 percentage points** down to **42.27%**.
- **Regional Attainment:** `APAC` leads at **112.13%** target attainment (+\$445.4K), `EMEA` (101.79%) and `North America` (101.69%) beat quota, and `LATAM` lags at **87.00%** (-\$308.1K).
- **RFM Retention Risk:** `Champions` + `Loyal Accounts` (46.52% of customers) drive **64.78%** of revenue, while **40 `At-Risk High Value` accounts** (\$1.75M historical revenue, 153.9 avg recency days) need immediate outreach.

## 4. Screenshots
- [`screenshots/01_executive_overview.png`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/screenshots/01_executive_overview.png)
- [`screenshots/02_product_margin.png`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/screenshots/02_product_margin.png)
- [`screenshots/03_customer_rfm.png`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/screenshots/03_customer_rfm.png)
- [`screenshots/04_regional_targets.png`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/screenshots/04_regional_targets.png)

## 5. Known Limitations
- **Binary `.pbix` Not Generated:** Power BI Desktop is not installed on the build environment, so a native `.pbix` binary could not be compiled automatically; all M scripts, DAX, theme JSON, and Star Schema instructions are provided for immediate import.
- **Live GitHub Push Pending Authorization:** Local files and documentation are repository-ready, awaiting user authorization/credentials for remote push.
