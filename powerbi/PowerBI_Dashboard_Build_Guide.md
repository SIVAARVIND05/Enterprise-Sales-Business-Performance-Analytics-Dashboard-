# Power BI Desktop Implementation & Star Schema Guide

This directory contains all production assets needed to assemble the **NovaMart Enterprise Sales Analytics Dashboard** inside Microsoft Power BI Desktop.

> **Environment Note:** Power BI Desktop is not installed on the build host, so a binary `.pbix` file was not auto-generated (per integrity policy, no synthetic `.pbix` binary is created). All Power Query (M), DAX measures, Star Schema relationships, theme JSON, and page layouts below are ready for direct import into Power BI Desktop.

---

## 1. Included Power BI Assets
- [`power_query_m_scripts.pq`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/power_query_m_scripts.pq) — Power Query (M) ingestion & cleansing queries for all 6 Star Schema tables.
- [`dax_measures.dax`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/dax_measures.dax) — 25+ DAX measures across Core Revenue, Time Intelligence, Customer KPIs, Target Attainment (`TREATAS` pattern), and Dynamic Titles.
- [`enterprise_theme.json`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/enterprise_theme.json) — Corporate executive JSON theme.

---

## 2. Exact Table Import Instructions (Power BI Desktop)
1. Open **Power BI Desktop** → **Home → Transform data** (opens Power Query Editor).
2. Create the folder parameter: **Manage Parameters → New Parameter** → Name: `pDataFolder`, Type: `Text`, Current Value: `C:\final yr projects\Enterprise_Sales_Analytics_Dashboard\data\` (include trailing backslash).
3. For each of the 6 queries in [`power_query_m_scripts.pq`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/power_query_m_scripts.pq) (`dim_regions`, `dim_date`, `dim_products`, `dim_customers`, `fact_sales_orders`, `fact_sales_targets`):
   - Click **New Source → Blank Query**.
   - Open **View → Advanced Editor**, paste the query's `let ... in` block, rename the query to match the table name, and verify data types.
4. Click **Close & Apply** to load all 6 tables into the semantic model.
5. **Apply Corporate Theme:** Go to **View → Themes dropdown → Browse for themes** and select [`enterprise_theme.json`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/enterprise_theme.json).

---

## 3. Star Schema Data Model & Date Intelligence Configuration

### Relationships (Model View)
Configure the following relationships (`Many-to-One (*:1)`, **Single** cross-filter direction):

```text
dim_date[date_key]         (1) ──▶ (*) fact_sales_orders[date_key]
dim_customers[customer_id] (1) ──▶ (*) fact_sales_orders[customer_id]
dim_products[product_id]   (1) ──▶ (*) fact_sales_orders[product_id]
dim_regions[region_id]     (1) ──▶ (*) fact_sales_orders[region_id]
dim_regions[region_id]     (1) ──▶ (*) fact_sales_targets[region_id]
```

> **Why `TREATAS` for `fact_sales_targets`?** Instead of creating ambiguous many-to-many relationships on `year_month` or `category`, `[Target Revenue]` and `[Target Profit]` in `dax_measures.dax` use `TREATAS(VALUES(dim_date[year_month]), ...)` and `TREATAS(VALUES(dim_products[category]), ...)` alongside the physical `dim_regions` relationship. This keeps the Star Schema clean and 100% single-directional.

### Date Intelligence Setup
1. Select `dim_date` → **Table tools → Mark as date table** → select `full_date`.
2. In **Data View**, configure **Sort by column**:
   - `dim_date[month_name]` → sort by `dim_date[month_num]`
   - `dim_date[quarter_label]` → sort by `dim_date[year]` (or create a numeric `year_quarter_sort = year * 10 + quarter`)
3. Create a dedicated `_Measures` table (**Home → Enter Data → `_Measures`**) and create each measure from [`dax_measures.dax`](file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/powerbi/dax_measures.dax) inside organized Display Folders (`01. Core Revenue`, `02. Order & Customer KPIs`, `03. Time Intelligence`, `04. Targets & Variance`, `05. Ranking & Titles`).

---

## 4. Four-Page Report Architecture, Slicers & Drill-Through

### Global Synced Slicers (Top Header on Pages 1–4)
- `dim_date[year]` (Tile / Dropdown)
- `dim_regions[region_name]` (Dropdown)
- `dim_customers[segment]` (Dropdown)
- `dim_products[category]` (Dropdown)
- `fact_sales_orders[sales_channel]` (Dropdown)
- Sync slicers across all 4 report pages via **View → Sync slicers**.

### Page 1: Executive Overview
- **KPI Cards (5):** `Net Revenue` (\$17.07M), `Gross Profit` (\$8.68M), `Gross Margin %` (50.86%), `Total Orders` (5,011), `Target Attainment %` (101.93%).
- **Line & Clustered Column Chart:** X = `dim_date[year_month]`, Column Y = `Net Revenue`, Line Y = `Target Revenue` & `Rolling 3M Revenue`.
- **Donut Chart:** `Net Revenue` by `dim_products[category]`.
- **Clustered Bar & Table:** `Net Revenue`, `Gross Margin %`, and `Avg Fulfillment Days` by `sales_channel`.

### Page 2: Product & Margin Analytics
- **Horizontal Bar Chart:** Top 10 `dim_products[product_name]` by `Net Revenue` (conditional color on `Gross Margin %`).
- **Scatter Plot:** X = `Units Sold`, Y = `Gross Margin %`, Size = `Net Revenue`, Legend = `Category` (isolates `Legacy BladeSwitch 24P` at -8.61% margin and `DataPulse BI` at 84.03%).
- **Matrix Table:** `Category → Sub-Category → Product Name` with `Units Sold`, `Net Revenue`, `Gross Profit`, `Gross Margin %`, `Average Discount %`, `Return Rate %`.

### Page 3: Customer Insights & RFM Segmentation
- **Clustered Column Chart:** `Net Revenue` and `Customer Lifetime Value (Avg)` by `dim_customers[segment]`.
- **RFM Visual (from SQL view `vw_customer_rfm`):** Customer count & Revenue share across `Champions`, `Loyal Accounts`, `Needs Re-engagement`, `At-Risk High Value`, and `Promising / Recent`.
- **Leaderboard Table:** Top Enterprise accounts with `Orders`, `Net Revenue`, `Gross Profit`, `Loyalty Tier`.

### Page 4: Regional & Target Performance
- **Filled / Bubble Map:** Location = `dim_regions[country]` / `dim_customers[city]`, Bubble Size = `Net Revenue`, Color = `Target Attainment %`.
- **Variance Bar Chart:** `Revenue Variance $` (`Actual - Target`) by `region_name` formatted via `[Target Status Color]` (`APAC +$445K`, `LATAM -$308K`).
- **Matrix:** `Quarter` × `Region` revenue trajectory.

### Drill-Through Page: `Order & Account Detail` (Hidden Page)
- **Drill-through fields:** Add `dim_regions[region_name]`, `dim_products[category]`, and `dim_customers[customer_name]` to the **Drill through** well.
- **Visuals:** Detailed order-line ledger (`order_id`, `order_date`, `product_name`, `order_status`, `discount_pct`, `net_revenue`, `gross_profit`) + Back button (`Left Arrow` action = Back). Right-click any bar or table row on Pages 1–4 → **Drill through → Order & Account Detail**.
