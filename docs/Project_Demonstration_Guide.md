# Project Demonstration Guide (5–7 Minute Walkthrough)

Use this step-by-step script when presenting the project in interviews, viva defenses, or portfolio reviews.

## 1. Architecture Pitch (45 seconds)
- Open [`README.md`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/README.md) and explain the 3-layer stack:
  - **Data & SQL Layer:** 6-table Star Schema in SQLite (`11,250` order lines, `5,343` orders, `520` customers, `34` SKUs).
  - **BI Modeling Layer:** Formula-driven MS Excel KPI Workbook + Power BI M/DAX/Theme suite.
  - **Presentation Layer:** Offline interactive 4-tab Web BI Dashboard.

## 2. Live SQL & Data Quality Demo (90 seconds)
- Run in terminal:
  ```powershell
  node scripts/run_sql_pipeline.mjs
  node scripts/test_dashboard_reconciliation.mjs
  ```
- Point out `0` failures on `vw_data_quality_audit` and highlight [`03_business_analysis_queries.sql`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/sql/03_business_analysis_queries.sql) (`LAG()` MoM growth, `NTILE(4)` RFM scoring, and Target Attainment).

## 3. MS Excel Workbook Demo (60 seconds)
- Open [`excel/Enterprise_Sales_KPI_Workbook.xlsx`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/excel/Enterprise_Sales_KPI_Workbook.xlsx):
  - Show `Executive_KPIs` where KPI cards and Category/Segment breakdowns use live `SUMIFS` formulas against `Sales_Data` (11,250 rows).
  - Switch to `Product_Performance` to show the automated `IF(...)` Health Flag calling out `Legacy BladeSwitch 24P` (`Low Margin Alert`) and `Budget Task Chair Classic` (`High Return Risk`).

## 4. Interactive Dashboard Demo (2 minutes)
- Open [`dashboard/index.html`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/dashboard/index.html) in Chrome:
  1. **Executive Overview:** Point out **\$17,071,410.70** Net Revenue, **50.86%** Margin, **5,011** Orders, **101.93%** Target Attainment. Filter to `Year = 2025` + `Region = APAC` -> show live recalculation to **\$1,573,902.73** (**111.73%** attainment), then click **Reset Slicers**.
  2. **Product & Margin:** Highlight `DataPulse BI` (84.03% margin) vs `16%+` discount erosion (42.27% margin) and the 34-SKU diagnostic table.
  3. **Customer & RFM:** Show **40 `At-Risk High Value` accounts** (\$1.75M) and click **Export Top Accounts CSV**.
  4. **Regional & Targets:** Contrast **APAC (112.13% / +\$445K)** vs **LATAM (87.00% / -\$308K)**.

## 5. Power BI Suite Walkthrough (45 seconds)
- Show [`powerbi/dax_measures.dax`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/dax_measures.dax) (`TREATAS` pattern + Time Intelligence) and [`powerbi/PowerBI_Dashboard_Build_Guide.md`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/PowerBI_Dashboard_Build_Guide.md).
