# Power BI & DAX Interview Questions (Project-Specific)

1. **How did you connect `fact_sales_targets` (monthly Region × Category grain) without creating a Many-to-Many relationship?**  
   `fact_sales_targets` links physically to `dim_regions[region_id]` (`*:1` single-direction). Rather than adding ambiguous M:M bridges on `year_month` or `category`, `[Target Revenue]` in `dax_measures.dax` uses `TREATAS(VALUES(dim_date[year_month]), fact_sales_targets[year_month])` and `TREATAS(VALUES(dim_products[category]), fact_sales_targets[category])` inside `CALCULATE`. That propagates calendar and product filters cleanly while keeping the Star Schema strictly single-directional.

2. **Why is `Mark as date table` mandatory for `TOTALYTD` and `SAMEPERIODLASTYEAR`?**  
   Without marking `dim_date[full_date]` as the official date table, Power BI auto-generates hidden local date tables and can fail time-intelligence evaluation when the relationship uses an integer surrogate key (`date_key`). Marking `dim_date` ensures `Net Revenue PY`, `YoY Revenue Growth %`, and `Rolling 3M Revenue` (`DATESINPERIOD`) evaluate accurately.

3. **Why use `DIVIDE(a, b, 0)` instead of `/` in DAX?**  
   `DIVIDE()` safely handles zero or blank denominators (e.g., months with zero returns or slices without targets) without throwing `#DIV/0!` errors in cards and matrices, and optimizes query plans in the VertiPaq formula engine.

4. **How does `[Target Status Color]` enable dynamic conditional formatting?**  
   It evaluates `[Target Attainment %]` using `SWITCH(TRUE(), ...)` and returns hex strings (`#10B981` for `>=105%`, `#2563EB` for `95–105%`, `#EF4444` for `<95%`), which are bound to visual bar/KPI colors via *Format style → Field value*.

5. **How did you implement drill-through without cluttering executive pages?**  
   A dedicated hidden detail page (`Order & Account Detail`) receives `region_name`, `category`, and `customer_name` in the Drill-through well, allowing executives to right-click any KPI visual and inspect underlying order lines (`order_id`, `discount_pct`, `gross_profit`) with a Back button.

6. **How did you enforce consistent visual styling across 4 report pages?**  
   Using `powerbi/enterprise_theme.json`, which standardizes the corporate color palette (`#1E40AF`, `#0EA5E9`, `#10B981`, `#F59E0B`), `Segoe UI` font hierarchy, card borders (`radius: 8`), and subtle shadows.
