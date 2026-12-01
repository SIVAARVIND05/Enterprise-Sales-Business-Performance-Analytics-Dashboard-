# Deployment & Reproduction Guide

## 1. Local Reproduction (Windows / macOS / Linux)
**Prerequisites:** Node.js v24+ (for native `node:sqlite`), Microsoft Excel (optional, to view/refresh `.xlsx`), Power BI Desktop (optional, to compile `.pbix`), Git.

```powershell
cd "c:\final yr projects\Enterprise_Sales_Analytics_Dashboard"

# 1. Regenerate deterministic CSV dataset
node scripts/generate_data.mjs

# 2. Build SQLite DB, run DQ audit, export Q1-Q10 & dashboard_data.js
node scripts/run_sql_pipeline.mjs

# 3. Rebuild formula-driven MS Excel workbook
node scripts/build_excel_workbook.mjs

# 4. Run full integrity & dashboard reconciliation test suite
node scripts/verify_project.mjs
node scripts/test_dashboard_reconciliation.mjs
```

## 2. Hosting the Web Dashboard (Static Deployment)
Because [`dashboard/index.html`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/dashboard/index.html) and [`dashboard/dashboard_data.js`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/dashboard/dashboard_data.js) require zero backend server or external CDN:
- **Local / Offline:** Double-click `dashboard/index.html` in any browser.
- **GitHub Pages:** In your GitHub repository → **Settings → Pages** → Deploy from branch `main` (or publish the `dashboard/` folder via a simple `index.html` redirect at repo root).
- **Netlify / Cloudflare Pages:** Drag-and-drop or point the publish directory to `dashboard/`.

## 3. Publishing the Power BI Report (Power BI Desktop → Power BI Service)
1. Follow [`powerbi/PowerBI_Dashboard_Build_Guide.md`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/PowerBI_Dashboard_Build_Guide.md) in Power BI Desktop to import `data/*.csv`, apply `enterprise_theme.json`, and create the 4 pages + drill-through page.
2. Save as `Enterprise_Sales_Analytics.pbix`.
3. Click **Home → Publish** → select your **Power BI Workspace** → configure scheduled refresh via an On-Premises Data Gateway (or cloud storage connector if CSVs are hosted in SharePoint/OneDrive).

## 4. Enterprise Warehouse Migration (SQLite → PostgreSQL / SQL Server)
- `sql/01_schema.sql` uses standard ANSI DDL (`PRIMARY KEY`, `REFERENCES`, `CHECK`, `CREATE INDEX`).
- For PostgreSQL/Snowflake/SQL Server, replace `julianday(a) - julianday(b)` in `02_data_quality_and_views.sql` with `DATEDIFF(day, b, a)` (SQL Server) or `(a::date - b::date)` (PostgreSQL).
