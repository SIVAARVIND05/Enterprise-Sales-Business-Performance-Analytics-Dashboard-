# Business Requirements Document (BRD)

**Project:** Enterprise Sales Business Performance Analytics Dashboard  
**Organization:** NovaMart Enterprise Retail  
**Version:** 1.0  

---

## 1. Executive Summary & Problem Statement
NovaMart Enterprise Retail operates across four global regions (**North America**, **EMEA**, **APAC**, **LATAM**) selling technology hardware, cloud software licenses, office furniture, and workplace supplies across four channels (**Direct Sales**, **Online Portal**, **Partner Channel**, **Retail Store**). Leadership lacks a unified view of:
- Multi-year revenue trajectory vs regional quota targets
- True net profitability after promotional discounting, shipping, and product returns
- High-value vs at-risk customer retention patterns across B2B and consumer segments

## 2. Stakeholders
- **VP of Global Sales:** Tracks regional quota attainment, YoY growth, and channel productivity.
- **Chief Financial Officer (CFO):** Monitors gross margin %, discount erosion, and return-rate leakage.
- **Product & Merchandising Lead:** Identifies top-performing SKUs and negative-margin/high-return products.
- **Customer Success / CRM Team:** Targets `At-Risk High Value` and `Needs Re-engagement` accounts using RFM scores.

## 3. Business Objectives & Success Criteria
1. Centralize 35 months of transactional sales and target data into a normalized **Star Schema**.
2. Enforce strict **data quality rules** (zero orphan keys, zero duplicate lines, reconciled revenue/margin math).
3. Deliver **three synchronized analytics interfaces**:
   - SQL analytical views & query pack (`Q1`–`Q10`)
   - Formula-driven MS Excel Executive KPI Workbook
   - Power BI semantic model + 4-page interactive Web BI Dashboard

## 4. Functional Requirements & KPI Definitions

| ID | Requirement / KPI | Business Definition / Formula |
| :--- | :--- | :--- |
| **FR-01** | Recognized Sales Scope | Only `Delivered` and `Shipped` orders count toward recognized revenue and profit. |
| **FR-02** | Net Revenue | `Gross Revenue - Discount Amount` |
| **FR-03** | Gross Profit & Margin % | `Net Revenue - COGS - (0.35 * Shipping Cost)` (non-cancelled); Margin % = `Gross Profit / Net Revenue` |
| **FR-04** | Average Order Value (AOV) | `Recognized Net Revenue / COUNT(DISTINCT Recognized order_id)` |
| **FR-05** | Return Rate % | `COUNT(DISTINCT Returned order_id) / COUNT(DISTINCT All order_id)` |
| **FR-06** | Target Attainment % | `Recognized Net Revenue / Target Revenue` (evaluated at Region × Year-Month × Category grain) |
| **FR-07** | RFM Segmentation | `NTILE(4)` scoring on Recency (days since last order), Frequency (orders), Monetary (net revenue) |
| **FR-08** | Interactive Slicing & Export | Filter metrics by Year, Region, Segment, Category, and Channel; export filtered tables to CSV. |

## 5. Non-Functional Requirements
- **Offline Availability:** Web dashboard and Excel workbook must function 100% offline with zero external CDN dependencies.
- **Reproducibility:** Full dataset, SQLite DB, query exports, and Excel workbook must regenerate deterministically from Node.js scripts.
- **Auditability:** Automated verification scripts must confirm zero discrepancy across SQLite, Excel, and Dashboard totals.
