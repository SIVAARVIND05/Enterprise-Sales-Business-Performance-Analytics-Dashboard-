import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

const ROOT = 'c:/final yr projects/Enterprise_Sales_Analytics_Dashboard';

// 1. Validate Power BI Theme JSON
const theme = JSON.parse(fs.readFileSync(path.join(ROOT, 'powerbi/enterprise_theme.json'), 'utf8'));
console.log(`Power BI Theme OK: ${theme.name} (${theme.dataColors.length} palette colors)`);

// 2. Validate dashboard_data.js and reconcile against SQLite (using exact distinct order/customer logic)
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'dashboard/dashboard_data.js'), 'utf8'), sandbox);
const D = sandbox.window.ENTERPRISE_SALES_DATA.dict;
const deliveredIdx = D.statuses.indexOf('Delivered');
const shippedIdx = D.statuses.indexOf('Shipped');
const recLines = sandbox.window.ENTERPRISE_SALES_DATA.lines.filter((t) => t[7] === deliveredIdx || t[7] === shippedIdx);

const jsRev = Math.round(recLines.reduce((s, t) => s + t[11], 0) * 100) / 100;
const jsOrders = new Set(recLines.map((t) => t[8])).size;
const jsCusts = new Set(recLines.map((t) => t[9])).size;

const db = new DatabaseSync(path.join(ROOT, 'data/enterprise_sales.db'), { readOnly: true });
const sqlRow = db.prepare('SELECT ROUND(SUM(net_revenue), 2) AS rev, COUNT(DISTINCT order_id) AS ord, COUNT(DISTINCT customer_id) AS cust FROM vw_sales_enriched WHERE is_recognized_sale = 1').get();
const audit = db.prepare('SELECT * FROM vw_data_quality_audit').get();
const dqSql = fs.readFileSync(path.join(ROOT, 'sql/04_data_quality_reconciliation.sql'), 'utf8');
const dqRows = db.prepare(dqSql).all();
db.close();

const dqFails = dqRows.filter((r) => r.failure_count > 0);
if (dqFails.length > 0) throw new Error('Data quality audit failed: ' + JSON.stringify(dqFails));

console.log(`SQL Audit OK: ${audit.total_order_lines} order lines, ${audit.total_distinct_orders} orders, ${dqRows.length}/${dqRows.length} DQ checks passed`);
console.log(`Reconciliation OK: JS(rev=$${jsRev.toFixed(2)}, ord=${jsOrders}, cust=${jsCusts}) == SQL(rev=$${sqlRow.rev.toFixed(2)}, ord=${sqlRow.ord}, cust=${sqlRow.cust})`);
if (Math.abs(jsRev - sqlRow.rev) > 0.1 || jsOrders !== sqlRow.ord || jsCusts !== sqlRow.cust) {
  throw new Error('Reconciliation mismatch!');
}

// 3. Verify all expected deliverables exist and are non-empty
const expectedFiles = [
  '.gitignore',
  'README.md',
  'data/enterprise_sales.db',
  'data/dim_date.csv',
  'data/dim_customers.csv',
  'data/dim_products.csv',
  'data/dim_regions.csv',
  'data/fact_sales_orders.csv',
  'data/fact_sales_targets.csv',
  'data/enterprise_sales_flat.csv',
  'sql/01_schema.sql',
  'sql/02_data_quality_and_views.sql',
  'sql/03_business_analysis_queries.sql',
  'sql/04_data_quality_reconciliation.sql',
  'excel/Enterprise_Sales_KPI_Workbook.xlsx',
  'excel/Excel_Workbook_Guide.md',
  'powerbi/dax_measures.dax',
  'powerbi/power_query_m_scripts.pq',
  'powerbi/enterprise_theme.json',
  'powerbi/PowerBI_Dashboard_Build_Guide.md',
  'dashboard/index.html',
  'dashboard/dashboard_data.js',
  'reports/Executive_KPI_Report.md',
  'docs/Business_Requirements_Document.md',
  'docs/Data_Dictionary.md',
  'docs/Data_Quality_and_Test_Report.md',
  'docs/Final_Project_Report.md',
  'docs/SQL_Interview_Questions.md',
  'docs/PowerBI_Interview_Questions.md',
  'docs/Business_Analyst_Interview_Questions.md',
  'docs/Project_Demonstration_Guide.md',
  'docs/Deployment_Guide.md',
  'screenshots/01_executive_overview.png',
  'screenshots/02_product_margin.png',
  'screenshots/03_customer_rfm.png',
  'screenshots/04_regional_targets.png'
];

for (const rel of expectedFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) throw new Error(`Missing deliverable: ${rel}`);
  const size = fs.statSync(full).size;
  if (size === 0) throw new Error(`Empty deliverable: ${rel}`);
  console.log(`  [OK] ${rel} (${(size / 1024).toFixed(1)} KB)`);
}
