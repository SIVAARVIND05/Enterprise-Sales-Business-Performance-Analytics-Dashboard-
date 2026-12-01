# Data Dictionary — Star Schema & Analytical Views

**Database:** `data/enterprise_sales.db` (SQLite) / `data/*.csv`

---

## 1. Dimension Tables

### `dim_regions` (4 rows)
| Column | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `region_id` | TEXT | `PRIMARY KEY` | Region code (`REG-NA`, `REG-EMEA`, `REG-APAC`, `REG-LATAM`) |
| `region_name` | TEXT | `NOT NULL` | Display region (`North America`, `EMEA`, `APAC`, `LATAM`) |
| `sub_region` | TEXT | `NOT NULL` | Geographic sub-territory |
| `country` | TEXT | `NOT NULL` | Primary regional hub country |
| `currency` | TEXT | `NOT NULL` | Reporting currency (`USD`) |
| `regional_director` | TEXT | `NOT NULL` | Accountable regional sales leader |

### `dim_date` (1,065 rows: `2024-01-01` to `2026-11-30`)
| Column | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `date_key` | INTEGER | `PRIMARY KEY` | Surrogate integer key (`YYYYMMDD`) |
| `full_date` | TEXT | `UNIQUE NOT NULL` | ISO date (`YYYY-MM-DD`) |
| `year` | INTEGER | `NOT NULL` | Calendar year (`2024`, `2025`, `2026`) |
| `quarter` | INTEGER | `NOT NULL` | Calendar quarter (`1`–`4`) |
| `quarter_label` | TEXT | `NOT NULL` | Formatted label (`Q1 2024`–`Q4 2026`) |
| `month_num` | INTEGER | `NOT NULL` | Month number (`1`–`12`) |
| `month_name` | TEXT | `NOT NULL` | Short month (`Jan`–`Dec`) |
| `year_month` | TEXT | `NOT NULL` | Year-month bucket (`YYYY-MM`) |
| `week_num` | INTEGER | `NOT NULL` | Calendar week number |
| `day_of_week` | TEXT | `NOT NULL` | Day abbreviation (`Sun`–`Sat`) |
| `is_weekend` | INTEGER | `NOT NULL` | `1` if Saturday/Sunday, else `0` |
| `fiscal_year` | TEXT | `NOT NULL` | April–March fiscal year (`FY2024`–`FY2027`) |
| `fiscal_quarter` | TEXT | `NOT NULL` | Fiscal quarter (`FQ1`–`FQ4`) |

### `dim_products` (34 rows)
| Column | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `product_id` | TEXT | `PRIMARY KEY` | SKU identifier (`PRD-101`–`PRD-408`) |
| `product_name` | TEXT | `NOT NULL` | Product display title |
| `category` | TEXT | `NOT NULL` | `Enterprise Hardware`, `Cloud & Software`, `Office Furniture`, `Workplace Supplies` |
| `sub_category` | TEXT | `NOT NULL` | Product sub-category |
| `brand` | TEXT | `NOT NULL` | Manufacturer / brand |
| `unit_cost` | REAL | `CHECK >= 0` | Standard landed unit cost (USD) |
| `unit_price` | REAL | `CHECK > 0` | Catalog list unit price (USD) |
| `standard_margin_pct` | REAL | `NOT NULL` | Pre-discount list margin % |

### `dim_customers` (520 rows)
| Column | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `customer_id` | TEXT | `PRIMARY KEY` | Customer ID (`CUST-1001`–`CUST-1520`) |
| `customer_name` | TEXT | `NOT NULL` | Account / consumer name |
| `segment` | TEXT | `NOT NULL` | `Enterprise`, `Mid-Market`, `SMB`, `Consumer` |
| `loyalty_tier` | TEXT | `NOT NULL` | `Platinum`, `Gold`, `Silver`, `Bronze`, `Standard` |
| `region_id` | TEXT | `FK → dim_regions` | Assigned customer region |
| `city`, `state` | TEXT | `NOT NULL` | Primary city and state/province code |
| `signup_date` | TEXT | `NOT NULL` | Account onboarding date (`YYYY-MM-DD`) |
| `account_manager` | TEXT | `NOT NULL` | Assigned rep or `Self-Service` |

---

## 2. Fact Tables

### `fact_sales_orders` (11,250 order lines / 5,343 distinct orders)
| Column | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `order_line_id` | TEXT | `PRIMARY KEY` | Unique order line key (`OL-000001`+) |
| `order_id` | TEXT | `NOT NULL` | Order header ID (`ORD-YYYY-NNNNN`) |
| `order_date` | TEXT | `NOT NULL` | Transaction date (`YYYY-MM-DD`) |
| `date_key` | INTEGER | `FK → dim_date` | Join key to `dim_date` |
| `ship_date` | TEXT | `NOT NULL` | Fulfillment ship date (`>= order_date`) |
| `customer_id` | TEXT | `FK → dim_customers` | Purchasing customer |
| `product_id` | TEXT | `FK → dim_products` | Purchased SKU |
| `region_id` | TEXT | `FK → dim_regions` | Sales region |
| `sales_channel` | TEXT | `NOT NULL` | `Direct Sales`, `Online Portal`, `Partner Channel`, `Retail Store` |
| `order_status` | TEXT | `NOT NULL` | `Delivered`, `Shipped`, `Returned`, `Cancelled` |
| `quantity` | INTEGER | `CHECK > 0` | Units ordered on line |
| `unit_price` | REAL | `NOT NULL` | Catalog unit price |
| `discount_pct` | REAL | `CHECK 0..100` | Line discount percentage (`0`–`25`) |
| `gross_revenue` | REAL | `NOT NULL` | `quantity * unit_price` |
| `discount_amount` | REAL | `NOT NULL` | `gross_revenue * (discount_pct / 100)` |
| `net_revenue` | REAL | `NOT NULL` | `gross_revenue - discount_amount` |
| `cogs` | REAL | `NOT NULL` | `quantity * unit_cost` |
| `shipping_cost` | REAL | `NOT NULL` | Line logistics freight cost |
| `gross_profit` | REAL | `NOT NULL` | `net_revenue - cogs - (0.35 * shipping_cost)` (for non-cancelled) |

### `fact_sales_targets` (560 rows)
| Column | Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `target_id` | TEXT | `PRIMARY KEY` | Composite target ID (`TGT-YYYYMM-REG-CAT`) |
| `year_month` | TEXT | `NOT NULL` | Target month (`YYYY-MM`) |
| `region_id` | TEXT | `FK → dim_regions` | Target region |
| `category` | TEXT | `NOT NULL` | Product category |
| `target_revenue` | REAL | `CHECK >= 0` | Monthly revenue quota (USD) |
| `target_profit` | REAL | `NOT NULL` | Monthly gross profit quota (USD) |

---

## 3. Analytical SQL Views
- `vw_data_quality_audit`: Single-row health check verifying 0 invalid amounts, 0 invalid ship dates, 0 orphan FKs, and 0 revenue reconciliation errors.
- `vw_sales_enriched`: Joined semantic layer adding `fulfillment_days`, `is_recognized_sale` (`1` for `Delivered`/`Shipped`), and all dimension attributes.
- `vw_customer_rfm`: Customer-level `recency_days`, `order_frequency`, `total_monetary_value`, `NTILE(4)` `r_score`/`f_score`/`m_score`, and assigned `rfm_tier`.
