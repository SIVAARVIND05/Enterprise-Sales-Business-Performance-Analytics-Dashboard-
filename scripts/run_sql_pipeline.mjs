import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ROOT = 'c:/final yr projects/Enterprise_Sales_Analytics_Dashboard';
const DATA_DIR = path.join(ROOT, 'data');
const EXPORT_DIR = path.join(DATA_DIR, 'exports');
const SQL_DIR = path.join(ROOT, 'sql');
const DB_PATH = path.join(DATA_DIR, 'enterprise_sales.db');

fs.mkdirSync(EXPORT_DIR, { recursive: true });
if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');

function parseCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  const lines = raw.split(/\r?\n/);
  const headers = parseCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const vals = parseCsvLine(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx];
    });
    rows.push(obj);
  }
  return { headers, rows };
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  out.push(cur);
  return out;
}

function loadTable(tableName, csvFile, numericCols = new Set()) {
  const { headers, rows } = parseCsv(path.join(DATA_DIR, csvFile));
  const placeholders = headers.map(() => '?').join(',');
  const stmt = db.prepare(`INSERT INTO ${tableName} (${headers.join(',')}) VALUES (${placeholders})`);
  db.exec('BEGIN TRANSACTION;');
  try {
    for (const r of rows) {
      const values = headers.map((h) => (numericCols.has(h) ? Number(r[h]) : r[h]));
      stmt.run(...values);
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  console.log(`Loaded ${tableName}: ${rows.length} rows`);
}

// 1. Run Schema DDL
const schemaSql = fs.readFileSync(path.join(SQL_DIR, '01_schema.sql'), 'utf8');
db.exec(schemaSql);
console.log('Applied 01_schema.sql');

// 2. Load Star Schema tables
loadTable('dim_regions', 'dim_regions.csv');
loadTable('dim_date', 'dim_date.csv', new Set(['date_key', 'year', 'quarter', 'month_num', 'week_num', 'is_weekend']));
loadTable('dim_products', 'dim_products.csv', new Set(['unit_cost', 'unit_price', 'standard_margin_pct']));
loadTable('dim_customers', 'dim_customers.csv');
loadTable(
  'fact_sales_orders',
  'fact_sales_orders.csv',
  new Set([
    'date_key', 'quantity', 'unit_price', 'discount_pct',
    'gross_revenue', 'discount_amount', 'net_revenue', 'cogs', 'shipping_cost', 'gross_profit'
  ])
);
loadTable('fact_sales_targets', 'fact_sales_targets.csv', new Set(['target_revenue', 'target_profit']));

// 3. Create Views & Run Data Quality Audit
const viewsSql = fs.readFileSync(path.join(SQL_DIR, '02_data_quality_and_views.sql'), 'utf8');
db.exec(viewsSql);
console.log('Applied 02_data_quality_and_views.sql');

const audit = db.prepare('SELECT * FROM vw_data_quality_audit').get();
console.log('\n--- Data Quality Audit ---');
console.table([audit]);
if (
  audit.invalid_amount_or_qty > 0 ||
  audit.invalid_ship_dates > 0 ||
  audit.orphan_customers > 0 ||
  audit.orphan_products > 0 ||
  audit.revenue_reconciliation_errors > 0
) {
  throw new Error('Data quality audit failed!');
}

// 4. Execute Named Analytical Queries from 03_business_analysis_queries.sql
const queriesRaw = fs.readFileSync(path.join(SQL_DIR, '03_business_analysis_queries.sql'), 'utf8');
const querySections = queriesRaw.split(/--\s*\[(Q\d+)\]\s*([^\r\n]+)/);

const exportsMap = {};
for (let i = 1; i < querySections.length; i += 3) {
  const qId = querySections[i];
  const qTitle = querySections[i + 1].trim();
  const qSql = querySections[i + 2].trim();
  const rows = db.prepare(qSql).all();
  exportsMap[qId] = { title: qTitle, rows };

  fs.writeFileSync(path.join(EXPORT_DIR, `${qId}.json`), JSON.stringify({ id: qId, title: qTitle, rows }, null, 2));
  if (rows.length > 0) {
    const cols = Object.keys(rows[0]);
    const csvLines = [cols.join(',')];
    for (const r of rows) {
      csvLines.push(cols.map((c) => {
        const v = r[c] ?? '';
        const s = String(v);
        return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(','));
    }
    fs.writeFileSync(path.join(EXPORT_DIR, `${qId}.csv`), csvLines.join('\n') + '\n');
  }
  console.log(`Executed [${qId}] ${qTitle} (${rows.length} rows)`);
}

// 5. Export dictionary-encoded line-level facts so Dashboard computes EXACT COUNT(DISTINCT order_id) & customer_id!
const allLines = db.prepare(`
  SELECT
    year,
    quarter_label,
    year_month,
    region_name,
    segment,
    category,
    sales_channel,
    order_status,
    order_id,
    customer_id,
    quantity,
    net_revenue,
    gross_profit,
    discount_pct,
    fulfillment_days
  FROM vw_sales_enriched
  ORDER BY order_date, order_line_id
`).all();

const dict = {
  quarters: [...new Set(allLines.map((r) => r.quarter_label))],
  yearMonths: [...new Set(allLines.map((r) => r.year_month))].sort(),
  regions: [...new Set(allLines.map((r) => r.region_name))].sort(),
  segments: [...new Set(allLines.map((r) => r.segment))].sort(),
  categories: [...new Set(allLines.map((r) => r.category))].sort(),
  channels: [...new Set(allLines.map((r) => r.sales_channel))].sort(),
  statuses: [...new Set(allLines.map((r) => r.order_status))].sort(),
  orders: [...new Set(allLines.map((r) => r.order_id))],
  customers: [...new Set(allLines.map((r) => r.customer_id))]
};

const idxOf = (arr) => {
  const m = new Map();
  arr.forEach((v, i) => m.set(v, i));
  return m;
};
const qMap = idxOf(dict.quarters);
const ymMap = idxOf(dict.yearMonths);
const rMap = idxOf(dict.regions);
const sMap = idxOf(dict.segments);
const cMap = idxOf(dict.categories);
const chMap = idxOf(dict.channels);
const stMap = idxOf(dict.statuses);
const oMap = idxOf(dict.orders);
const cuMap = idxOf(dict.customers);

// Compact tuple per order line:
// [year, ymIdx, qIdx, regIdx, segIdx, catIdx, chIdx, stIdx, ordIdx, custIdx, qty, netRev, grossProf, discPct, days]
const compactLines = allLines.map((r) => [
  r.year,
  ymMap.get(r.year_month),
  qMap.get(r.quarter_label),
  rMap.get(r.region_name),
  sMap.get(r.segment),
  cMap.get(r.category),
  chMap.get(r.sales_channel),
  stMap.get(r.order_status),
  oMap.get(r.order_id),
  cuMap.get(r.customer_id),
  r.quantity,
  r.net_revenue,
  r.gross_profit,
  r.discount_pct,
  r.fulfillment_days
]);

const targetCube = db.prepare(`
  SELECT
    t.year_month,
    CAST(SUBSTR(t.year_month, 1, 4) AS INTEGER) AS year,
    r.region_name,
    t.category,
    ROUND(SUM(t.target_revenue), 2) AS target_revenue,
    ROUND(SUM(t.target_profit), 2) AS target_profit
  FROM fact_sales_targets t
  JOIN dim_regions r ON t.region_id = r.region_id
  GROUP BY t.year_month, r.region_name, t.category
`).all();

const dashboardPayload = {
  generatedAt: new Date().toISOString(),
  audit,
  queries: exportsMap,
  dict,
  lines: compactLines,
  targets: targetCube
};

fs.writeFileSync(
  path.join(ROOT, 'dashboard', 'dashboard_data.js'),
  `window.ENTERPRISE_SALES_DATA = ${JSON.stringify(dashboardPayload)};\n`
);
fs.writeFileSync(path.join(EXPORT_DIR, 'all_analytics_summary.json'), JSON.stringify(exportsMap, null, 2));

console.log(`\nExported ${compactLines.length} compact lines and ${targetCube.length} targets to dashboard/dashboard_data.js`);
db.close();
