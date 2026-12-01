# Executive KPI & Business Performance Report — NovaMart Enterprise Retail

**Reporting Period:** January 1, 2024 – November 30, 2026 (35 Months)  
**Data Source:** Verified SQLite Star Schema (`enterprise_sales.db` — 11,250 order lines / 5,343 distinct orders; 0 data quality errors)  
**Revenue Recognition Basis:** Completed & In-Transit Orders (`Delivered` + `Shipped`, 5,011 orders)

---

## 1. Executive KPI Summary (2024–2026)

| Year | Recognized Orders | Active Customers | Units Sold | Gross Revenue | Discounts Granted | Net Revenue | Gross Profit | Margin % | AOV | Return Rate % |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **2024** | 1,363 | 372 | 10,811 | \$4,965,042.00 | \$324,295.52 | \$4,640,746.48 | \$2,362,620.70 | 50.91% | \$3,404.80 | 5.14% |
| **2025** | 1,787 | 460 | 14,102 | \$6,659,194.00 | \$425,721.96 | \$6,233,472.04 | \$3,161,390.33 | 50.72% | \$3,488.23 | 4.62% |
| **2026 (Jan–Nov)** | 1,861 | 504 | 14,452 | \$6,618,095.00 | \$420,902.82 | \$6,197,192.18 | \$3,159,033.64 | 50.98% | \$3,330.03 | 4.34% |
| **Cumulative Total** | **5,011** | **516** *(unique)* | **39,365** | **\$18,242,331.00** | **\$1,170,920.30** | **\$17,071,410.70** | **\$8,683,044.67** | **50.86%** | **\$3,406.79** | **4.66%** |

### Key Headline Findings
1. **Strong Multi-Year Expansion:** Net revenue grew **+34.32% YoY** from 2024 (\$4.64M) to 2025 (\$6.23M). Through November 2026, YTD revenue (\$6.20M) has already reached 99.4% of full-year 2025 with December still ahead, while order return rates steadily improved from **5.14%** (2024) to **4.34%** (2026).
2. **Margin Engine:** `Cloud & Software` delivers **28.79%** of total revenue (\$4.91M) but contributes **46.55%** of total gross profit (\$4.04M) at an **82.26% gross margin**, whereas `Enterprise Hardware` drives top-line scale (\$7.12M, 41.68% share) at a **34.21%** margin.

---

## 2. Product Portfolio & Margin Diagnostics (SQL `Q3` & `Q4`)

### Category Breakdown
| Category | SKUs | Orders | Units Sold | Net Revenue | Gross Profit | Margin % | Revenue Share |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Enterprise Hardware** | 10 | 2,205 | 7,386 | \$7,116,002.34 | \$2,434,281.51 | 34.21% | 41.68% |
| **Cloud & Software** | 8 | 2,453 | 8,604 | \$4,914,044.02 | \$4,042,149.02 | 82.26% | 28.79% |
| **Office Furniture** | 8 | 1,779 | 5,904 | \$2,919,589.15 | \$1,180,033.63 | 40.42% | 17.10% |
| **Workplace Supplies** | 8 | 2,464 | 17,471 | \$2,121,775.19 | \$1,026,580.51 | 48.38% | 12.43% |

### Top 5 Revenue-Generating Products
1. **RackServer X400 Compute Node** (`Enterprise Hardware`) — \$1,703,200.17 Net Rev | 32.60% Margin | 468 units
2. **DataPulse BI Analytics Suite (Annual)** (`Cloud & Software`) — \$1,316,208.00 Net Rev | **84.03% Margin** | 1,168 licenses
3. **ProBook Ultra 14" Executive** (`Enterprise Hardware`) — \$1,253,221.00 Net Rev | 35.59% Margin | 993 units
4. **ProBook Enterprise 16" Workstation** (`Enterprise Hardware`) — \$1,125,389.24 Net Rev | 34.14% Margin | 803 units
5. **Acoustic Pod Solo Booth** (`Office Furniture`) — \$847,142.89 Net Rev | 36.37% Margin | 256 units

### Margin Erosion & Return Risk Alerts
- **Negative-Margin SKU:** `Legacy BladeSwitch 24P (Clearance)` (`PRD-109`) generated \$138,893.40 in net revenue but **-\$11,965.04 in gross profit (-8.61% margin)** with an average discount of 15.97% and a 9.45% line return rate.
- **High-Return SKU:** `Budget Task Chair Classic` (`PRD-308`) posted a **12.50% line return rate** and only **6.19% margin** (\$5,092.34 profit on \$82,267.15 revenue).
- **Discount Sensitivity (`Q10`):** Full-price lines (0% discount) maintain a **54.61% margin**, whereas `11–15%` promotional discounts drop margin to **42.75%** and `16%+` deep discounts compress margin to **42.27%**.

---

## 3. Customer Segmentation & RFM Analysis (SQL `Q5` & `Q6`)

### Segment Behavior
| Segment | Active Customers | Orders | Orders / Cust | Net Revenue | Avg Order Value | Avg Customer LTV |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Enterprise** | 98 | 951 | 9.70 | \$6,429,041.79 | \$6,760.30 | \$65,602.47 |
| **Mid-Market** | 169 | 1,647 | 9.75 | \$5,681,601.14 | \$3,449.67 | \$33,618.94 |
| **SMB** | 145 | 1,307 | 9.01 | \$2,980,471.36 | \$2,280.39 | \$20,554.97 |
| **Consumer** | 104 | 1,106 | 10.63 | \$1,980,296.41 | \$1,790.50 | \$19,041.31 |

### RFM Tier Distribution (516 Active Accounts)
| RFM Tier | Customers | Share % | Avg Recency (Days) | Avg Orders | Total Revenue | Revenue Share % |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Champions** | 107 | 20.74% | 21.4 | 13.6 | \$5,811,897.79 | 34.04% |
| **Loyal Accounts** | 133 | 25.78% | 100.3 | 13.0 | \$5,247,454.38 | 30.74% |
| **Needs Re-engagement** | 143 | 27.71% | 119.0 | 6.4 | \$2,870,488.07 | 16.81% |
| **At-Risk High Value** | 40 | 7.75% | 153.9 | 7.5 | \$1,750,616.60 | 10.25% |
| **Promising / Recent** | 93 | 18.02% | 23.4 | 6.6 | \$1,390,953.86 | 8.15% |

> **Retention Opportunity:** **40 `At-Risk High Value` accounts** (7.75% of customers) represent **\$1.75M (10.25%)** of historical revenue with an average recency of **153.9 days** — prime candidates for targeted account manager outreach.

---

## 4. Regional Target Attainment & Channel Mix (SQL `Q8` & `Q9`)

| Region | Director | Actual Revenue | Target Revenue | Variance ($) | Attainment % | Margin % |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| **North America** | Sarah Jenkins | \$6,660,396.90 | \$6,549,440.93 | +\$110,955.97 | 101.69% | 51.21% |
| **EMEA** | Marcus Vance | \$4,233,010.70 | \$4,158,581.96 | +\$74,428.74 | 101.79% | 51.18% |
| **APAC** | Priya Nair | \$4,116,134.05 | \$3,670,779.10 | +\$445,354.95 | **112.13%** | 50.85% |
| **LATAM** | Carlos Mendez | \$2,061,869.05 | \$2,369,939.05 | -\$308,070.00 | **87.00%** | 49.12% |

- **Channel Highlights:** `Direct Sales` leads in revenue (\$6.75M, 4.00d avg fulfillment), while `Online Portal` leads in order volume (1,841 orders, \$5.12M) and achieves the highest gross margin (**51.54%**) with faster fulfillment (**2.51 days**).

---

## 5. Strategic Recommendations
1. **Sunset or Reprice Margin-Dilutive SKUs:** Discontinue `Legacy BladeSwitch 24P` (-8.61% margin) and review supplier quality on `Budget Task Chair Classic` (12.50% return rate).
2. **Enforce Discount Guardrails in LATAM:** Cap discretionary discounts at 10% for standard hardware/furniture orders in LATAM and bundle high-margin `Cloud & Software` licenses (`DataPulse BI`, `NovaShield`) to lift LATAM margin from 49.12% toward the 51%+ company benchmark.
3. **Launch Executive Win-Back Campaign:** Prioritize the **40 `At-Risk High Value` accounts** (\$43.8K avg LTV) with Q4 renewal incentives before churn solidifies.
4. **Reallocate Quota Capacity Toward APAC:** Given APAC's **112.13% target attainment**, expand partner-channel enablement in Singapore, Tokyo, and Bengaluru.
