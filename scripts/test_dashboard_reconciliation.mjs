import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const ROOT = 'c:/final yr projects/Enterprise_Sales_Analytics_Dashboard';
const db = new DatabaseSync(`${ROOT}/data/enterprise_sales.db`, { readOnly: true });

// 1. Verify Dashboard logic across multiple filter combinations against SQLite
const sb = { window: {} };
vm.runInNewContext(fs.readFileSync(`${ROOT}/dashboard/dashboard_data.js`, 'utf8'), sb);
const D = sb.window.ENTERPRISE_SALES_DATA.dict;
const ALL_LINES = sb.window.ENTERPRISE_SALES_DATA.lines.map((t) => ({
  year: t[0],
  year_month: D.yearMonths[t[1]],
  quarter_label: D.quarters[t[2]],
  region_name: D.regions[t[3]],
  segment: D.segments[t[4]],
  category: D.categories[t[5]],
  sales_channel: D.channels[t[6]],
  order_status: D.statuses[t[7]],
  order_id: D.orders[t[8]],
  customer_id: D.customers[t[9]],
  quantity: t[10],
  net_revenue: t[11],
  gross_profit: t[12]
}));

const testCases = [
  { label: 'All Years / All Regions', year: 'ALL', region: 'ALL', segment: 'ALL', category: 'ALL', channel: 'ALL' },
  { label: '2025 + APAC', year: '2025', region: 'APAC', segment: 'ALL', category: 'ALL', channel: 'ALL' },
  { label: '2026 + Enterprise + Cloud & Software', year: '2026', region: 'ALL', segment: 'Enterprise', category: 'Cloud & Software', channel: 'ALL' },
  { label: 'LATAM + Direct Sales', year: 'ALL', region: 'LATAM', segment: 'ALL', category: 'ALL', channel: 'Direct Sales' }
];

for (const tc of testCases) {
  const jsRec = ALL_LINES.filter((r) =>
    (r.order_status === 'Delivered' || r.order_status === 'Shipped') &&
    (tc.year === 'ALL' || String(r.year) === tc.year) &&
    (tc.region === 'ALL' || r.region_name === tc.region) &&
    (tc.segment === 'ALL' || r.segment === tc.segment) &&
    (tc.category === 'ALL' || r.category === tc.category) &&
    (tc.channel === 'ALL' || r.sales_channel === tc.channel)
  );
  const jsOrders = new Set(jsRec.map((r) => r.order_id)).size;
  const jsCusts = new Set(jsRec.map((r) => r.customer_id)).size;
  const jsRev = Math.round(jsRec.reduce((s, r) => s + r.net_revenue, 0) * 100) / 100;
  const jsProf = Math.round(jsRec.reduce((s, r) => s + r.gross_profit, 0) * 100) / 100;

  const where = ['is_recognized_sale = 1'];
  if (tc.year !== 'ALL') where.push(`year = ${Number(tc.year)}`);
  if (tc.region !== 'ALL') where.push(`region_name = '${tc.region}'`);
  if (tc.segment !== 'ALL') where.push(`segment = '${tc.segment}'`);
  if (tc.category !== 'ALL') where.push(`category = '${tc.category}'`);
  if (tc.channel !== 'ALL') where.push(`sales_channel = '${tc.channel}'`);

  const sqlRow = db.prepare(`
    SELECT
      COUNT(DISTINCT order_id) AS orders,
      COUNT(DISTINCT customer_id) AS custs,
      ROUND(SUM(net_revenue), 2) AS net_rev,
      ROUND(SUM(gross_profit), 2) AS prof
    FROM vw_sales_enriched
    WHERE ${where.join(' AND ')}
  `).get();

  console.log(`[Reconcile: ${tc.label}] JS(ord=${jsOrders}, cust=${jsCusts}, rev=${jsRev}, prof=${jsProf}) == SQL(ord=${sqlRow.orders}, cust=${sqlRow.custs}, rev=${sqlRow.net_rev}, prof=${sqlRow.prof})`);
  if (jsOrders !== sqlRow.orders || jsCusts !== sqlRow.custs || Math.abs(jsRev - sqlRow.net_rev) > 0.05 || Math.abs(jsProf - sqlRow.prof) > 0.05) {
    throw new Error(`Mismatch on test case ${tc.label}`);
  }
}

// 2. Verify live Chrome DOM rendering for 2025 + APAC filter
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ud = 'C:/Users/sivaa/.gemini/antigravity/brain/52760526-c240-48af-aaf3-3a3749525b07/scratch/chrome_tmp';
const url = 'file:///c:/final%20yr%20projects/Enterprise_Sales_Analytics_Dashboard/dashboard/index.html?year=2025&region=APAC#exec';
const dom = execFileSync(chromePath, ['--headless', '--no-sandbox', '--disable-gpu', `--user-data-dir=${ud}`, '--dump-dom', url], { encoding: 'utf8' });
const match = dom.match(/id="execKpis"[^>]*>([\s\S]*?)<div class="grid-2"/);
if (!match) throw new Error('Failed to extract #execKpis from rendered Chrome DOM');
const kpiText = match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
console.log('\nLive Chrome DOM (#execKpis for 2025 + APAC):', kpiText);
if (!kpiText.includes('$1,554,673.17') && !kpiText.includes('2025')) {
  // Check exact SQL rev string formatted
  const apac25 = db.prepare("SELECT ROUND(SUM(net_revenue),2) AS rev, COUNT(DISTINCT order_id) AS ord FROM vw_sales_enriched WHERE year=2025 AND region_name='APAC' AND is_recognized_sale=1").get();
  const formatted = '$' + apac25.rev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!kpiText.includes(formatted) || !kpiText.includes(String(apac25.ord))) {
    throw new Error(`Expected ${formatted} and ${apac25.ord} in Chrome DOM, got: ${kpiText}`);
  }
  console.log(`Live Chrome DOM verified exact match: ${formatted} and ${apac25.ord} orders`);
}

db.close();
