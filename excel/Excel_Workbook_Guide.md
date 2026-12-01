# MS Excel KPI Workbook Guide (`Enterprise_Sales_KPI_Workbook.xlsx`)

This workbook connects raw transaction data (**11,250 order lines** across 2024–2026) directly to executive KPI tables using dynamic Excel formulas (`SUMIFS`, `IFERROR`, `AVERAGE`, `IF`, `COUNTA`) with `fullCalcOnLoad="1"` enabled.

## Workbook Sheets

| Sheet | Purpose | Key Excel Formulas Used |
| :--- | :--- | :--- |
| `Executive_KPIs` | Executive scorecard: Overall KPIs, Annual YoY Growth, Category & Segment Mix | `SUMIFS` filtering `Sales_Data` by Year, Category, Segment, and Recognized Status (`Delivered` + `Shipped`); `IFERROR` for Margin % and YoY Growth % |
| `Monthly_Trends` | 35-month timeline (`2024-01` to `2026-11`) with Target Attainment & 3-Month Rolling Avg | `IFERROR(E3/D3,0)`, `AVERAGE(D3:D5)` rolling 3-month window, MoM growth % |
| `Product_Performance` | All 34 SKUs ranked by Net Revenue with automated Health Flag diagnostics | `IF(I3<0.25,"Low Margin Alert",IF(K3>0.065,"High Return Risk","Healthy"))` |
| `Customer_RFM_Segments` | RFM Tier distribution (`Champions`, `Loyal Accounts`, `At-Risk High Value`, etc.) + Top 25 Accounts | Share of Customer & Revenue `%` formulas linked to totals |
| `Regional_Targets` | Regional Target vs Actual variance & Channel performance breakdown | Live `SUMIFS` against `Sales_Data` compared to regional targets |
| `Sales_Data` | Full 11,250-row denormalized transaction ledger with AutoFilter & frozen header | Source table for all `SUMIFS` formulas and PivotTables |

## Recommended Excel Enhancements (PivotTables & Slicers)
1. Click any cell inside `Sales_Data!A1:T11251` and press `Ctrl + T` to convert it into a named Excel Table (`tblSalesData`).
2. Go to **Insert → PivotTable** on a new sheet:
   - **Pivot 1 (Revenue Trend)**: Rows = `Year-Month`, Columns = `Region`, Values = `Sum of Net Revenue`.
   - **Pivot 2 (Segment & Category Matrix)**: Rows = `Category`, Columns = `Segment`, Values = `Sum of Gross Profit`.
3. Insert **Slicers** for `Year`, `Region`, `Segment`, and `Channel` and link them via **Report Connections** to both PivotTables.
4. Apply **Conditional Formatting → Color Scales** on `Monthly_Trends` Attainment % and **Icon Sets** on `Product_Performance` Margin %.
