# Enterprise Sales Business Performance Analytics Dashboard

An end-to-end Business Intelligence, SQL Analytics, MS Excel, and Power BI portfolio project built for **NovaMart Enterprise Retail** (Jan 2024 – Nov 2026).

> **Project Scope:** Analyze 35 months of multi-channel sales transactions (`11,250` order lines / `5,343` distinct orders across `520` accounts and `34` SKUs) to track revenue growth, profitability, RFM customer retention, discount margin erosion, and regional target attainment.

---

## Dashboard Previews

### 1. Executive Overview & Monthly Target Benchmark
![Executive Overview](screenshots/01_executive_overview.png)

### 2. Product Portfolio, Margin Diagnostics & Discount Erosion
![Product & Margin](screenshots/02_product_margin.png)

### 3. Customer Segment Behavior & RFM Tier Concentration
![Customer & RFM](screenshots/03_customer_rfm.png)

### 4. Regional Actual vs Target Attainment
![Regional & Targets](screenshots/04_regional_targets.png)

---

## Verified Key Findings (`enterprise_sales.db`)

| KPI / Business Dimension | Verified Result |
| :--- | :--- |
| **Recognized Net Revenue (`Delivered` + `Shipped`)** | **\$17,071,410.70** across **5,011** orders (**39,365** units) |
| **Gross Profit & Margin** | **\$8,683,044.67** (**50.86%** gross margin) |
| **Year-over-Year Growth** | **+34.32% YoY** (2024: \$4.64M → 2025: \$6.23M; 2026 Jan–Nov: \$6.20M) |
| **Average Order Value (AOV) & Return Rate** | **\$3,406.79** AOV · **4.66%** return rate (improved from 5.14% in 2024 to 4.34% in 2026) |
| **Top Profit Category** | `Cloud & Software` (**82.26%** margin; \$4.04M profit on \$4.91M revenue) |
| **Margin & Return Outliers** | `Legacy BladeSwitch 24P`: **-8.61%** margin (-\$11,965); `Budget Task Chair Classic`: **12.50%** return rate |
| **Discount Impact** | Full-price lines earn **54.61%** margin vs **42.27%** on `16%+` deep discounts |
| **Regional Quota Attainment** | **APAC: 112.13%** (+\$445.4K) · **EMEA: 101.79%** · **NA: 101.69%** · **LATAM: 87.00%** (-\$308.1K) |
| **RFM Retention Risk** | **40 `At-Risk High Value` accounts** hold **\$1,750,616.60** (10.25% of revenue) |

---

## Repository Structure

```text
Enterprise_Sales_Analytics_Dashboard/
├── dashboard/
│   ├── index.html                  # Offline 4-tab interactive BI dashboard + CSV export
│   └── dashboard_data.js           # Dictionary-encoded line facts & targets from SQLite
├── data/
│   ├── dim_*.csv / fact_*.csv      # Star Schema CSVs (date, regions, products, customers, orders, targets)
│   ├── enterprise_sales_flat.csv   # Denormalized 11,250-row flat ledger
│   ├── enterprise_sales.db         # SQLite Star Schema database
│   └── exports/                    # Verified Q1–Q10 SQL query outputs (JSON & CSV)
├── docs/
│   ├── Business_Requirements_Document.md
│   ├── Data_Dictionary.md
│   ├── Data_Quality_and_Test_Report.md
│   ├── Final_Project_Report.md
│   ├── Deployment_Guide.md
│   ├── Project_Demonstration_Guide.md
│   ├── SQL_Interview_Questions.md
│   ├── PowerBI_Interview_Questions.md
│   └── Business_Analyst_Interview_Questions.md
├── excel/
│   ├── Enterprise_Sales_KPI_Workbook.xlsx # 6-sheet Excel KPI workbook with live SUMIFS formulas
│   └── Excel_Workbook_Guide.md
├── powerbi/
│   ├── dax_measures.dax            # 25+ DAX measures (Core, Time Intelligence, TREATAS Targets)
│   ├── power_query_m_scripts.pq    # Power Query (M) ETL scripts
│   ├── enterprise_theme.json       # Corporate Power BI JSON theme
│   └── PowerBI_Dashboard_Build_Guide.md
├── reports/
│   └── Executive_KPI_Report.md
├── screenshots/                    # Verified Chrome captures of all 4 dashboard tabs
├── scripts/
│   ├── generate_data.mjs
│   ├── run_sql_pipeline.mjs
│   ├── build_excel_workbook.mjs
│   ├── verify_project.mjs
│   └── test_dashboard_reconciliation.mjs
└── sql/
    ├── 01_schema.sql
    ├── 02_data_quality_and_views.sql
    ├── 03_business_analysis_queries.sql
    └── 04_data_quality_reconciliation.sql
```

---

## Quick Start & Verification

**Requirements:** Node.js v24+ (`node:sqlite` built-in). Works 100% offline.

```powershell
# 1. Regenerate dataset, rebuild SQLite DB, and export analytics
node scripts/generate_data.mjs
node scripts/run_sql_pipeline.mjs

# 2. Rebuild formula-driven MS Excel workbook
node scripts/build_excel_workbook.mjs

# 3. Run full integrity & reconciliation tests (23 SQL checks + Excel + Chrome DOM)
node scripts/verify_project.mjs
node scripts/test_dashboard_reconciliation.mjs
```

- **Open Web Dashboard:** Open [`dashboard/index.html`](dashboard/index.html) directly in any browser.
- **Open Excel Scorecard:** Open [`excel/Enterprise_Sales_KPI_Workbook.xlsx`](excel/Enterprise_Sales_KPI_Workbook.xlsx) in Microsoft Excel.
- **Build Power BI `.pbix`:** Follow [`powerbi/PowerBI_Dashboard_Build_Guide.md`](powerbi/PowerBI_Dashboard_Build_Guide.md) using the M scripts, DAX measures, and JSON theme in [`powerbi/`](powerbi/).

---

## Documentation & Interview Prep
- [`Final_Project_Report.md`](docs/Final_Project_Report.md) · [`Business_Requirements_Document.md`](docs/Business_Requirements_Document.md) · [`Data_Dictionary.md`](docs/Data_Dictionary.md)
- [`Data_Quality_and_Test_Report.md`](docs/Data_Quality_and_Test_Report.md) · [`Executive_KPI_Report.md`](reports/Executive_KPI_Report.md)
- [`Project_Demonstration_Guide.md`](docs/Project_Demonstration_Guide.md) · [`Deployment_Guide.md`](docs/Deployment_Guide.md)
- Interview Q&A: [`SQL`](docs/SQL_Interview_Questions.md) · [`Power BI & DAX`](docs/PowerBI_Interview_Questions.md) · [`Business Analyst`](docs/Business_Analyst_Interview_Questions.md)
