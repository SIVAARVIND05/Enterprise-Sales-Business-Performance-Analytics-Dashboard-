// ============================================================================
// NovaMart Enterprise Retail - Power Query (M) ETL Scripts
// Update the parameter `pDataFolder` to point to your local `data\` folder.
// ============================================================================

// Parameter: pDataFolder
"c:\\final yr projects\\Enterprise_Sales_Analytics_Dashboard\\data\\" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]

// ----------------------------------------------------------------------------
// Query 1: dim_regions
// ----------------------------------------------------------------------------
let
    Source = Csv.Document(File.Contents(pDataFolder & "dim_regions.csv"), [Delimiter=",", Columns=6, Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedTable = Table.TransformColumnTypes(PromotedHeaders, {
        {"region_id", type text},
        {"region_name", type text},
        {"sub_region", type text},
        {"country", type text},
        {"currency", type text},
        {"regional_director", type text}
    })
in
    TypedTable

// ----------------------------------------------------------------------------
// Query 2: dim_date
// ----------------------------------------------------------------------------
let
    Source = Csv.Document(File.Contents(pDataFolder & "dim_date.csv"), [Delimiter=",", Columns=13, Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedTable = Table.TransformColumnTypes(PromotedHeaders, {
        {"date_key", Int64.Type},
        {"full_date", type date},
        {"year", Int64.Type},
        {"quarter", Int64.Type},
        {"quarter_label", type text},
        {"month_num", Int64.Type},
        {"month_name", type text},
        {"year_month", type text},
        {"week_num", Int64.Type},
        {"day_of_week", type text},
        {"is_weekend", Int64.Type},
        {"fiscal_year", type text},
        {"fiscal_quarter", type text}
    })
in
    TypedTable

// ----------------------------------------------------------------------------
// Query 3: dim_products
// ----------------------------------------------------------------------------
let
    Source = Csv.Document(File.Contents(pDataFolder & "dim_products.csv"), [Delimiter=",", Columns=8, Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedTable = Table.TransformColumnTypes(PromotedHeaders, {
        {"product_id", type text},
        {"product_name", type text},
        {"category", type text},
        {"sub_category", type text},
        {"brand", type text},
        {"unit_cost", Currency.Type},
        {"unit_price", Currency.Type},
        {"standard_margin_pct", type number}
    })
in
    TypedTable

// ----------------------------------------------------------------------------
// Query 4: dim_customers
// ----------------------------------------------------------------------------
let
    Source = Csv.Document(File.Contents(pDataFolder & "dim_customers.csv"), [Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedTable = Table.TransformColumnTypes(PromotedHeaders, {
        {"customer_id", type text},
        {"customer_name", type text},
        {"segment", type text},
        {"loyalty_tier", type text},
        {"region_id", type text},
        {"city", type text},
        {"state", type text},
        {"signup_date", type date},
        {"account_manager", type text}
    })
in
    TypedTable

// ----------------------------------------------------------------------------
// Query 5: fact_sales_orders
// ----------------------------------------------------------------------------
let
    Source = Csv.Document(File.Contents(pDataFolder & "fact_sales_orders.csv"), [Delimiter=",", Columns=19, Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedTable = Table.TransformColumnTypes(PromotedHeaders, {
        {"order_line_id", type text},
        {"order_id", type text},
        {"order_date", type date},
        {"date_key", Int64.Type},
        {"ship_date", type date},
        {"customer_id", type text},
        {"product_id", type text},
        {"region_id", type text},
        {"sales_channel", type text},
        {"order_status", type text},
        {"quantity", Int64.Type},
        {"unit_price", Currency.Type},
        {"discount_pct", type number},
        {"gross_revenue", Currency.Type},
        {"discount_amount", Currency.Type},
        {"net_revenue", Currency.Type},
        {"cogs", Currency.Type},
        {"shipping_cost", Currency.Type},
        {"gross_profit", Currency.Type}
    }),
    AddedYearMonth = Table.AddColumn(TypedTable, "year_month", each Date.ToText([order_date], "yyyy-MM"), type text),
    AddedFulfillmentDays = Table.AddColumn(AddedYearMonth, "fulfillment_days", each Duration.Days([ship_date] - [order_date]), Int64.Type)
in
    AddedFulfillmentDays

// ----------------------------------------------------------------------------
// Query 6: fact_sales_targets
// ----------------------------------------------------------------------------
let
    Source = Csv.Document(File.Contents(pDataFolder & "fact_sales_targets.csv"), [Delimiter=",", Columns=6, Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    TypedTable = Table.TransformColumnTypes(PromotedHeaders, {
        {"target_id", type text},
        {"year_month", type text},
        {"region_id", type text},
        {"category", type text},
        {"target_revenue", Currency.Type},
        {"target_profit", Currency.Type}
    })
in
    TypedTable
