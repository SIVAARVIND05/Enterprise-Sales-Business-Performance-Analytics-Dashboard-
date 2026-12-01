# Business Analyst Interview Questions & Answers (Project-Specific)

1. **Walk me through the business problem and how your KPIs tie to decisions.**  
   NovaMart needed visibility across growth, profitability, customer retention, and quota attainment. Instead of tracking gross revenue alone, we paired **Net Revenue (\$17.07M)** with **Gross Margin % (50.86%)**, **Return Rate % (4.66%)**, **RFM Customer Tiers**, and **Target Attainment % (101.93%)** so leadership sees *where* growth is profitable (APAC + Cloud & Software) vs *where* volume destroys margin (clearance hardware & deep LATAM discounts).

2. **What was the single most actionable insight you uncovered?**  
   `Enterprise Hardware` is #1 in revenue (41.68% share, \$7.12M) at 34.21% margin, while `Cloud & Software` (28.79% share, \$4.91M) generates **46.55% of all gross profit** (\$4.04M at 82.26% margin). Meanwhile, `Legacy BladeSwitch 24P (Clearance)` actually produces **negative profit (-\$11,965.04, -8.61% margin)** due to 15.97% average discounts and a 9.45% return rate. Stopping clearance discounting and bundling Cloud Software lifts net margin immediately.

3. **Why did LATAM miss its sales target (87.00% attainment) while APAC hit 112.13%?**  
   LATAM experienced both lower order volume (614 orders, -\$308,070 variance vs target) and heavier promotional discounting, pulling regional margin down to **49.12%** vs **51.21%** in North America. Across the company, `16%+` deep discounts reduce gross margin from **54.61%** (full price) to **42.27%**.

4. **How would you prioritize CRM outreach using your RFM analysis?**  
   Instead of broad email blasts, CRM should focus on the **40 `At-Risk High Value` accounts** (7.75% of customers, **\$1.75M / 10.25% of revenue**, avg recency **153.9 days**) with executive account reviews, while migrating the **93 `Promising / Recent` accounts** (23.4 days recency) into multi-year software subscriptions.

5. **How did you ensure stakeholders could trust the numbers across Excel, SQL, and the Dashboard?**  
   We established a single **Recognized Sales** rule (`Delivered` + `Shipped`), ran 23 automated SQL data-quality checks (`0` errors), caught and fixed a cross-category `COUNT(DISTINCT order_id)` double-counting bug during audit, and verified exact penny-level reconciliation (`$17,071,410.70`) across SQLite, Excel, and the Web Dashboard.
