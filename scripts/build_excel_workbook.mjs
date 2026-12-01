import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';

const ROOT = 'c:/final yr projects/Enterprise_Sales_Analytics_Dashboard';
const DB_PATH = path.join(ROOT, 'data', 'enterprise_sales.db');
const XLSX_PATH = path.join(ROOT, 'excel', 'Enterprise_Sales_KPI_Workbook.xlsx');
fs.mkdirSync(path.dirname(XLSX_PATH), { recursive: true });

// Minimal deterministic ZIP writer (Store/Deflate) using node:zlib
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compBuf);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compBuf.length, 20);
    central.writeUInt32LE(rawBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);

    centralParts.push(central, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function xmlEsc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(idx) {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

// Style indices matching styles.xml below:
// 0: default
// 1: Title (14pt bold navy)
// 2: Subtitle (10pt italic slate)
// 3: Section Header (11pt bold white on slate-navy)
// 4: Table Header (10pt bold white on dark navy)
// 5: Text cell
// 6: Integer (#,##0)
// 7: Currency ($#,##0.00)
// 8: Currency whole ($#,##0)
// 9: Percent (0.0%)
// 10: Total/KPI label (bold, light blue fill)
// 11: Total Currency ($#,##0.00 bold, light blue fill)
// 12: Total Integer (#,##0 bold, light blue fill)
// 13: Total Percent (0.0% bold, light blue fill)
// 14: KPI Big Value ($#,##0 bold 13pt navy, soft tint)

function renderSheetXml({ rows, colWidths, freezeRow = 0, autoFilterRef = null }) {
  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const sheetViews = freezeRow > 0
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRow}" topLeftCell="A${freezeRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

  const rowXmls = [];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;
    const rowNum = r + 1;
    const cells = [];
    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (cell === null || cell === undefined) continue;
      const ref = `${colLetter(c)}${rowNum}`;
      if (typeof cell === 'object' && cell !== null && ('v' in cell || 'f' in cell)) {
        const sAttr = cell.s !== undefined ? ` s="${cell.s}"` : '';
        if (cell.f) {
          const tAttr = typeof cell.cached === 'string' ? ' t="str"' : '';
          const valTag = cell.cached !== undefined ? `<v>${xmlEsc(cell.cached)}</v>` : '';
          cells.push(`<c r="${ref}"${tAttr}${sAttr}><f>${xmlEsc(cell.f)}</f>${valTag}</c>`);
        } else if (typeof cell.v === 'number') {
          cells.push(`<c r="${ref}"${sAttr}><v>${cell.v}</v></c>`);
        } else {
          cells.push(`<c r="${ref}" t="inlineStr"${sAttr}><is><t>${xmlEsc(cell.v)}</t></is></c>`);
        }
      } else if (typeof cell === 'number') {
        cells.push(`<c r="${ref}" s="5"><v>${cell}</v></c>`);
      } else {
        cells.push(`<c r="${ref}" t="inlineStr" s="5"><is><t>${xmlEsc(cell)}</t></is></c>`);
      }
    }
    rowXmls.push(`<row r="${rowNum}">${cells.join('')}</row>`);
  }

  const afXml = autoFilterRef ? `<autoFilter ref="${autoFilterRef}"/>` : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${sheetViews}
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowXmls.join('')}</sheetData>
  ${afXml}
</worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3">
    <numFmt numFmtId="164" formatCode="$#,##0.00"/>
    <numFmt numFmtId="165" formatCode="$#,##0"/>
    <numFmt numFmtId="166" formatCode="0.0%"/>
  </numFmts>
  <fonts count="6">
    <font><sz val="10"/><color rgb="FF1E293B"/><name val="Calibri"/></font>
    <font><b/><sz val="15"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF475569"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF1D4ED8"/><name val="Calibri"/></font>
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF334155"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border/>
    <border><bottom style="thin"><color rgb="FFCBD5E1"/></bottom></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="15">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="3" fillId="3" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"/>
    <xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0"/>
    <xf numFmtId="164" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="3" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="166" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="165" fontId="5" fillId="5" borderId="1" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

const db = new DatabaseSync(DB_PATH, { readOnly: true });

// Query data for workbook sheets
const salesData = db.prepare(`
  SELECT
    order_line_id, order_id, order_date, year, quarter_label, year_month,
    region_name, segment, sales_channel, order_status,
    product_name, category, quantity, unit_price, discount_pct,
    gross_revenue, discount_amount, net_revenue, cogs, gross_profit
  FROM vw_sales_enriched
  ORDER BY order_date, order_line_id
`).all();

const monthlyRows = db.prepare(`
  SELECT
    year_month,
    year,
    COUNT(DISTINCT CASE WHEN is_recognized_sale = 1 THEN order_id END) AS orders,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit
  FROM vw_sales_enriched
  GROUP BY year_month, year
  ORDER BY year_month
`).all();

const monthlyTargets = new Map(
  db.prepare(`SELECT year_month, ROUND(SUM(target_revenue), 2) AS tgt FROM fact_sales_targets GROUP BY year_month`)
    .all()
    .map((r) => [r.year_month, r.tgt])
);

const productPerf = db.prepare(`
  SELECT
    product_id, product_name, category, sub_category,
    SUM(CASE WHEN is_recognized_sale = 1 THEN quantity ELSE 0 END) AS units_sold,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN net_revenue ELSE 0 END), 2) AS net_revenue,
    ROUND(SUM(CASE WHEN is_recognized_sale = 1 THEN gross_profit ELSE 0 END), 2) AS gross_profit,
    ROUND(AVG(CASE WHEN is_recognized_sale = 1 THEN discount_pct END) / 100.0, 4) AS avg_disc,
    ROUND(1.0 * SUM(CASE WHEN order_status = 'Returned' THEN 1 ELSE 0 END) / COUNT(*), 4) AS return_rate
  FROM vw_sales_enriched
  GROUP BY product_id, product_name, category, sub_category
  ORDER BY net_revenue DESC
`).all();

const rfmTiers = db.prepare(`
  SELECT
    rfm_tier,
    COUNT(*) AS customer_count,
    ROUND(AVG(recency_days), 1) AS avg_recency,
    ROUND(AVG(order_frequency), 1) AS avg_freq,
    ROUND(SUM(total_monetary_value), 2) AS total_revenue,
    ROUND(AVG(total_monetary_value), 2) AS avg_ltv
  FROM vw_customer_rfm
  GROUP BY rfm_tier
  ORDER BY total_revenue DESC
`).all();

const topCustomers = db.prepare(`
  SELECT customer_id, customer_name, segment, loyalty_tier, region_name, order_frequency, recency_days, total_monetary_value, total_profit, rfm_tier
  FROM vw_customer_rfm
  ORDER BY total_monetary_value DESC
  LIMIT 25
`).all();

const regTargets = db.prepare(`
  SELECT r.region_name, r.regional_director, ROUND(SUM(t.target_revenue), 2) AS target_revenue
  FROM fact_sales_targets t
  JOIN dim_regions r ON t.region_id = r.region_id
  GROUP BY r.region_name, r.regional_director
  ORDER BY target_revenue DESC
`).all();

const lastDataRow = salesData.length + 1;

// Pre-compute exact cached values from recognized salesData (Delivered + Shipped)
const recSales = salesData.filter((r) => r.order_status === 'Delivered' || r.order_status === 'Shipped');
const sumField = (arr, fn) => Math.round(arr.reduce((s, r) => s + fn(r), 0) * 100) / 100;
const totNetRev = sumField(recSales, (r) => r.net_revenue);
const totProfit = sumField(recSales, (r) => r.gross_profit);
const totUnits = recSales.reduce((s, r) => s + r.quantity, 0);
const totDisc = sumField(recSales, (r) => r.discount_amount);

const yrStats = [2024, 2025, 2026].map((yr, i, arr) => {
  const sub = recSales.filter((r) => r.year === yr);
  const rev = sumField(sub, (r) => r.net_revenue);
  const prof = sumField(sub, (r) => r.gross_profit);
  const units = sub.reduce((s, r) => s + r.quantity, 0);
  return { yr, rev, prof, margin: rev ? prof / rev : 0, units };
});

const catList = ['Enterprise Hardware', 'Cloud & Software', 'Office Furniture', 'Workplace Supplies'];
const catStats = catList.map((cat) => {
  const sub = recSales.filter((r) => r.category === cat);
  const rev = sumField(sub, (r) => r.net_revenue);
  const prof = sumField(sub, (r) => r.gross_profit);
  const units = sub.reduce((s, r) => s + r.quantity, 0);
  return { cat, rev, prof, margin: rev ? prof / rev : 0, share: totNetRev ? rev / totNetRev : 0, units };
});

const segList = ['Enterprise', 'Mid-Market', 'SMB', 'Consumer'];
const segStats = segList.map((seg) => {
  const sub = recSales.filter((r) => r.segment === seg);
  const rev = sumField(sub, (r) => r.net_revenue);
  const prof = sumField(sub, (r) => r.gross_profit);
  const units = sub.reduce((s, r) => s + r.quantity, 0);
  return { seg, rev, prof, margin: rev ? prof / rev : 0, share: totNetRev ? rev / totNetRev : 0, units };
});

// Sheet 1: Executive_KPIs (with live SUMIFS formulas linked to Sales_Data!)
const execRows = [
  [{ v: 'NovaMart Enterprise Retail - Executive Sales KPI Scorecard', s: 1 }],
  [{ v: 'Coverage: Jan 2024 - Nov 2026 | Live formulas linked to Sales_Data sheet (Recognized Sales = Delivered + Shipped)', s: 2 }],
  [],
  [{ v: 'OVERALL RECOGNIZED PERFORMANCE SUMMARY', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Total Net Revenue', s: 4 },
    { v: 'Total Gross Profit', s: 4 },
    { v: 'Gross Margin %', s: 4 },
    { v: 'Total Units Sold', s: 4 },
    { v: 'Total Discounts Granted', s: 4 },
    { v: 'Total Line Items', s: 4 }
  ],
  [
    { f: `SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: totNetRev, s: 14 },
    { f: `SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: totProfit, s: 14 },
    { f: 'IFERROR(B6/A6,0)', cached: totNetRev ? totProfit / totNetRev : 0, s: 13 },
    { f: `SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: totUnits, s: 12 },
    { f: `SUMIFS(Sales_Data!Q2:Q${lastDataRow},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!Q2:Q${lastDataRow},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: totDisc, s: 14 },
    { f: `COUNTA(Sales_Data!A2:A${lastDataRow})`, cached: salesData.length, s: 12 }
  ],
  [],
  [{ v: 'ANNUAL REVENUE & MARGIN GROWTH (LIVE SUMIFS)', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Year', s: 4 },
    { v: 'Net Revenue', s: 4 },
    { v: 'Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 },
    { v: 'Units Sold', s: 4 },
    { v: 'YoY Revenue Growth %', s: 4 }
  ],
  ...yrStats.map((ys, idx) => {
    const rNum = 10 + idx;
    const prevRev = idx > 0 ? yrStats[idx - 1].rev : 0;
    return [
      { v: ys.yr, s: 5 },
      { f: `SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!D2:D${lastDataRow},${ys.yr},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!D2:D${lastDataRow},${ys.yr},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: ys.rev, s: 7 },
      { f: `SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!D2:D${lastDataRow},${ys.yr},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!D2:D${lastDataRow},${ys.yr},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: ys.prof, s: 7 },
      { f: `IFERROR(C${rNum}/B${rNum},0)`, cached: ys.margin, s: 9 },
      { f: `SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!D2:D${lastDataRow},${ys.yr},Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!D2:D${lastDataRow},${ys.yr},Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: ys.units, s: 6 },
      idx === 0 ? { v: 'Baseline', s: 5 } : { f: `IFERROR((B${rNum}-B${rNum - 1})/B${rNum - 1},0)`, cached: prevRev ? (ys.rev - prevRev) / prevRev : 0, s: 9 }
    ];
  }),
  [
    { v: 'Total', s: 10 },
    { f: 'SUM(B10:B12)', cached: totNetRev, s: 11 },
    { f: 'SUM(C10:C12)', cached: totProfit, s: 11 },
    { f: 'IFERROR(C13/B13,0)', cached: totNetRev ? totProfit / totNetRev : 0, s: 13 },
    { f: 'SUM(E10:E12)', cached: totUnits, s: 12 },
    { v: '-', s: 10 }
  ],
  [],
  [{ v: 'CATEGORY PERFORMANCE BREAKDOWN (LIVE SUMIFS)', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Product Category', s: 4 },
    { v: 'Net Revenue', s: 4 },
    { v: 'Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 },
    { v: 'Revenue Share %', s: 4 },
    { v: 'Units Sold', s: 4 }
  ],
  ...catStats.map((cs, idx) => {
    const rNum = 17 + idx;
    return [
      { v: cs.cat, s: 5 },
      { f: `SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!L2:L${lastDataRow},"${cs.cat}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!L2:L${lastDataRow},"${cs.cat}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: cs.rev, s: 7 },
      { f: `SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!L2:L${lastDataRow},"${cs.cat}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!L2:L${lastDataRow},"${cs.cat}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: cs.prof, s: 7 },
      { f: `IFERROR(C${rNum}/B${rNum},0)`, cached: cs.margin, s: 9 },
      { f: `IFERROR(B${rNum}/$B$21,0)`, cached: cs.share, s: 9 },
      { f: `SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!L2:L${lastDataRow},"${cs.cat}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!L2:L${lastDataRow},"${cs.cat}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: cs.units, s: 6 }
    ];
  }),
  [
    { v: 'Total', s: 10 },
    { f: 'SUM(B17:B20)', cached: totNetRev, s: 11 },
    { f: 'SUM(C17:C20)', cached: totProfit, s: 11 },
    { f: 'IFERROR(C21/B21,0)', cached: totNetRev ? totProfit / totNetRev : 0, s: 13 },
    { f: 'SUM(E17:E20)', cached: 1, s: 13 },
    { f: 'SUM(F17:F20)', cached: totUnits, s: 12 }
  ],
  [],
  [{ v: 'CUSTOMER SEGMENT BREAKDOWN (LIVE SUMIFS)', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Segment', s: 4 },
    { v: 'Net Revenue', s: 4 },
    { v: 'Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 },
    { v: 'Revenue Share %', s: 4 },
    { v: 'Units Sold', s: 4 }
  ],
  ...segStats.map((ss, idx) => {
    const rNum = 25 + idx;
    return [
      { v: ss.seg, s: 5 },
      { f: `SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!H2:H${lastDataRow},"${ss.seg}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!H2:H${lastDataRow},"${ss.seg}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: ss.rev, s: 7 },
      { f: `SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!H2:H${lastDataRow},"${ss.seg}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!H2:H${lastDataRow},"${ss.seg}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: ss.prof, s: 7 },
      { f: `IFERROR(C${rNum}/B${rNum},0)`, cached: ss.margin, s: 9 },
      { f: `IFERROR(B${rNum}/$B$29,0)`, cached: ss.share, s: 9 },
      { f: `SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!H2:H${lastDataRow},"${ss.seg}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!M2:M${lastDataRow},Sales_Data!H2:H${lastDataRow},"${ss.seg}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: ss.units, s: 6 }
    ];
  }),
  [
    { v: 'Total', s: 10 },
    { f: 'SUM(B25:B28)', cached: totNetRev, s: 11 },
    { f: 'SUM(C25:C28)', cached: totProfit, s: 11 },
    { f: 'IFERROR(C29/B29,0)', cached: totNetRev ? totProfit / totNetRev : 0, s: 13 },
    { f: 'SUM(E25:E28)', cached: 1, s: 13 },
    { f: 'SUM(F25:F28)', cached: totUnits, s: 12 }
  ]
];

// Sheet 2: Monthly_Trends
const monthlySheetRows = [
  [{ v: 'Monthly Revenue, Margin, Target Attainment & Rolling 3-Month Trend', s: 1 }],
  [
    { v: 'Year-Month', s: 4 },
    { v: 'Year', s: 4 },
    { v: 'Orders', s: 4 },
    { v: 'Net Revenue', s: 4 },
    { v: 'Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 },
    { v: 'Target Revenue', s: 4 },
    { v: 'Attainment %', s: 4 },
    { v: 'MoM Growth %', s: 4 },
    { v: '3M Rolling Avg Revenue', s: 4 }
  ],
  ...monthlyRows.map((m, idx) => {
    const r = idx + 3;
    const tgt = monthlyTargets.get(m.year_month) || 0;
    const prevM = idx > 0 ? monthlyRows[idx - 1].net_revenue : 0;
    const winSlice = monthlyRows.slice(Math.max(0, idx - 2), idx + 1);
    const roll3 = winSlice.reduce((s, x) => s + x.net_revenue, 0) / winSlice.length;
    return [
      { v: m.year_month, s: 5 },
      { v: m.year, s: 5 },
      { v: m.orders, s: 6 },
      { v: m.net_revenue, s: 7 },
      { v: m.gross_profit, s: 7 },
      { f: `IFERROR(E${r}/D${r},0)`, cached: m.net_revenue ? m.gross_profit / m.net_revenue : 0, s: 9 },
      { v: tgt, s: 7 },
      { f: `IFERROR(D${r}/G${r},0)`, cached: tgt ? m.net_revenue / tgt : 0, s: 9 },
      idx === 0 ? { v: 0, s: 9 } : { f: `IFERROR((D${r}-D${r - 1})/D${r - 1},0)`, cached: prevM ? (m.net_revenue - prevM) / prevM : 0, s: 9 },
      idx < 2 ? { f: `AVERAGE(D$3:D${r})`, cached: roll3, s: 7 } : { f: `AVERAGE(D${r - 2}:D${r})`, cached: roll3, s: 7 }
    ];
  })
];

// Sheet 3: Product_Performance
const productSheetRows = [
  [{ v: 'Product Portfolio Performance & Risk Diagnostics (All 34 SKUs)', s: 1 }],
  [
    { v: 'Rank', s: 4 },
    { v: 'Product ID', s: 4 },
    { v: 'Product Name', s: 4 },
    { v: 'Category', s: 4 },
    { v: 'Sub-Category', s: 4 },
    { v: 'Units Sold', s: 4 },
    { v: 'Net Revenue', s: 4 },
    { v: 'Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 },
    { v: 'Avg Discount %', s: 4 },
    { v: 'Return Rate %', s: 4 },
    { v: 'Health Flag', s: 4 }
  ],
  ...productPerf.map((p, idx) => {
    const r = idx + 3;
    const mgn = p.net_revenue ? p.gross_profit / p.net_revenue : 0;
    const flag = mgn < 0.25 ? 'Low Margin Alert' : p.return_rate > 0.065 ? 'High Return Risk' : 'Healthy';
    return [
      { v: idx + 1, s: 6 },
      { v: p.product_id, s: 5 },
      { v: p.product_name, s: 5 },
      { v: p.category, s: 5 },
      { v: p.sub_category, s: 5 },
      { v: p.units_sold, s: 6 },
      { v: p.net_revenue, s: 7 },
      { v: p.gross_profit, s: 7 },
      { f: `IFERROR(H${r}/G${r},0)`, cached: mgn, s: 9 },
      { v: p.avg_disc, s: 9 },
      { v: p.return_rate, s: 9 },
      { f: `IF(I${r}<0.25,"Low Margin Alert",IF(K${r}>0.065,"High Return Risk","Healthy"))`, cached: flag, s: 5 }
    ];
  })
];

// Sheet 4: Customer_RFM_Segments
const customerSheetRows = [
  [{ v: 'Customer RFM Segmentation & Top 25 Enterprise Accounts', s: 1 }],
  [{ v: 'RFM TIER SUMMARY', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'RFM Tier', s: 4 },
    { v: 'Customers', s: 4 },
    { v: 'Customer Share %', s: 4 },
    { v: 'Avg Recency (Days)', s: 4 },
    { v: 'Avg Orders', s: 4 },
    { v: 'Total Revenue', s: 4 },
    { v: 'Revenue Share %', s: 4 },
    { v: 'Avg Customer LTV', s: 4 }
  ],
  ...rfmTiers.map((t, idx) => {
    const r = idx + 4;
    const totalRow = 4 + rfmTiers.length;
    const totRfmCust = rfmTiers.reduce((s, x) => s + x.customer_count, 0);
    const totRfmRev = sumField(rfmTiers, (x) => x.total_revenue);
    return [
      { v: t.rfm_tier, s: 5 },
      { v: t.customer_count, s: 6 },
      { f: `IFERROR(B${r}/$B$${totalRow},0)`, cached: totRfmCust ? t.customer_count / totRfmCust : 0, s: 9 },
      { v: t.avg_recency, s: 6 },
      { v: t.avg_freq, s: 6 },
      { v: t.total_revenue, s: 7 },
      { f: `IFERROR(F${r}/$F$${totalRow},0)`, cached: totRfmRev ? t.total_revenue / totRfmRev : 0, s: 9 },
      { f: `IFERROR(F${r}/B${r},0)`, cached: t.customer_count ? t.total_revenue / t.customer_count : 0, s: 7 }
    ];
  }),
  [
    { v: 'Total', s: 10 },
    { f: `SUM(B4:B${3 + rfmTiers.length})`, cached: rfmTiers.reduce((s, x) => s + x.customer_count, 0), s: 12 },
    { f: `SUM(C4:C${3 + rfmTiers.length})`, cached: 1, s: 13 },
    { v: '-', s: 10 },
    { v: '-', s: 10 },
    { f: `SUM(F4:F${3 + rfmTiers.length})`, cached: sumField(rfmTiers, (x) => x.total_revenue), s: 11 },
    { f: `SUM(G4:G${3 + rfmTiers.length})`, cached: 1, s: 13 },
    { f: `IFERROR(F${4 + rfmTiers.length}/B${4 + rfmTiers.length},0)`, cached: sumField(rfmTiers, (x) => x.total_revenue) / rfmTiers.reduce((s, x) => s + x.customer_count, 0), s: 11 }
  ],
  [],
  [{ v: 'TOP 25 CUSTOMERS BY LIFETIME REVENUE', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Customer ID', s: 4 },
    { v: 'Customer Name', s: 4 },
    { v: 'Segment', s: 4 },
    { v: 'Loyalty Tier', s: 4 },
    { v: 'Region', s: 4 },
    { v: 'Orders', s: 4 },
    { v: 'Recency (Days)', s: 4 },
    { v: 'Lifetime Revenue', s: 4 },
    { v: 'Lifetime Profit', s: 4 },
    { v: 'RFM Tier', s: 4 }
  ],
  ...topCustomers.map((c) => [
    { v: c.customer_id, s: 5 },
    { v: c.customer_name, s: 5 },
    { v: c.segment, s: 5 },
    { v: c.loyalty_tier, s: 5 },
    { v: c.region_name, s: 5 },
    { v: c.order_frequency, s: 6 },
    { v: c.recency_days, s: 6 },
    { v: c.total_monetary_value, s: 7 },
    { v: c.total_profit, s: 7 },
    { v: c.rfm_tier, s: 5 }
  ])
];

// Sheet 5: Regional_Targets (formulas linked directly to Sales_Data!)
const regRows = [
  [{ v: 'Regional & Sales Channel Performance vs Targets (Live SUMIFS)', s: 1 }],
  [{ v: 'REGIONAL TARGET ATTAINMENT', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Region', s: 4 },
    { v: 'Regional Director', s: 4 },
    { v: 'Actual Net Revenue', s: 4 },
    { v: 'Target Revenue', s: 4 },
    { v: 'Variance ($)', s: 4 },
    { v: 'Target Attainment %', s: 4 },
    { v: 'Actual Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 }
  ],
  ...regTargets.map((reg, idx) => {
    const r = idx + 4;
    const sub = recSales.filter((x) => x.region_name === reg.region_name);
    const rev = sumField(sub, (x) => x.net_revenue);
    const prof = sumField(sub, (x) => x.gross_profit);
    return [
      { v: reg.region_name, s: 5 },
      { v: reg.regional_director, s: 5 },
      { f: `SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!G2:G${lastDataRow},"${reg.region_name}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!G2:G${lastDataRow},"${reg.region_name}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: rev, s: 7 },
      { v: reg.target_revenue, s: 7 },
      { f: `C${r}-D${r}`, cached: Math.round((rev - reg.target_revenue) * 100) / 100, s: 7 },
      { f: `IFERROR(C${r}/D${r},0)`, cached: reg.target_revenue ? rev / reg.target_revenue : 0, s: 9 },
      { f: `SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!G2:G${lastDataRow},"${reg.region_name}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!G2:G${lastDataRow},"${reg.region_name}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: prof, s: 7 },
      { f: `IFERROR(G${r}/C${r},0)`, cached: rev ? prof / rev : 0, s: 9 }
    ];
  }),
  [
    { v: 'Total', s: 10 },
    { v: '-', s: 10 },
    { f: 'SUM(C4:C7)', cached: totNetRev, s: 11 },
    { f: 'SUM(D4:D7)', cached: sumField(regTargets, (x) => x.target_revenue), s: 11 },
    { f: 'C8-D8', cached: Math.round((totNetRev - sumField(regTargets, (x) => x.target_revenue)) * 100) / 100, s: 11 },
    { f: 'IFERROR(C8/D8,0)', cached: totNetRev / sumField(regTargets, (x) => x.target_revenue), s: 13 },
    { f: 'SUM(G4:G7)', cached: totProfit, s: 11 },
    { f: 'IFERROR(G8/C8,0)', cached: totProfit / totNetRev, s: 13 }
  ],
  [],
  [{ v: 'SALES CHANNEL BREAKDOWN (LIVE SUMIFS)', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }],
  [
    { v: 'Sales Channel', s: 4 },
    { v: 'Net Revenue', s: 4 },
    { v: 'Gross Profit', s: 4 },
    { v: 'Margin %', s: 4 },
    { v: 'Revenue Share %', s: 4 }
  ],
  ...['Direct Sales', 'Online Portal', 'Partner Channel', 'Retail Store'].map((ch, idx) => {
    const r = idx + 12;
    const sub = recSales.filter((x) => x.sales_channel === ch);
    const rev = sumField(sub, (x) => x.net_revenue);
    const prof = sumField(sub, (x) => x.gross_profit);
    return [
      { v: ch, s: 5 },
      { f: `SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!I2:I${lastDataRow},"${ch}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!R2:R${lastDataRow},Sales_Data!I2:I${lastDataRow},"${ch}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: rev, s: 7 },
      { f: `SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!I2:I${lastDataRow},"${ch}",Sales_Data!J2:J${lastDataRow},"Delivered")+SUMIFS(Sales_Data!T2:T${lastDataRow},Sales_Data!I2:I${lastDataRow},"${ch}",Sales_Data!J2:J${lastDataRow},"Shipped")`, cached: prof, s: 7 },
      { f: `IFERROR(C${r}/B${r},0)`, cached: rev ? prof / rev : 0, s: 9 },
      { f: `IFERROR(B${r}/$B$16,0)`, cached: totNetRev ? rev / totNetRev : 0, s: 9 }
    ];
  }),
  [
    { v: 'Total', s: 10 },
    { f: 'SUM(B12:B15)', cached: totNetRev, s: 11 },
    { f: 'SUM(C12:C15)', cached: totProfit, s: 11 },
    { f: 'IFERROR(C16/B16,0)', cached: totProfit / totNetRev, s: 13 },
    { f: 'SUM(E12:E15)', cached: 1, s: 13 }
  ]
];

// Sheet 6: Sales_Data (full 11,250 rows!)
const salesHeader = [
  'Order Line ID', 'Order ID', 'Order Date', 'Year', 'Quarter', 'Year-Month',
  'Region', 'Segment', 'Channel', 'Status', 'Product Name', 'Category',
  'Quantity', 'Unit Price', 'Discount %', 'Gross Revenue', 'Discount Amount',
  'Net Revenue', 'COGS', 'Gross Profit'
].map((h) => ({ v: h, s: 4 }));

const salesSheetRows = [
  salesHeader,
  ...salesData.map((r) => [
    { v: r.order_line_id, s: 5 },
    { v: r.order_id, s: 5 },
    { v: r.order_date, s: 5 },
    { v: r.year, s: 6 },
    { v: r.quarter_label, s: 5 },
    { v: r.year_month, s: 5 },
    { v: r.region_name, s: 5 },
    { v: r.segment, s: 5 },
    { v: r.sales_channel, s: 5 },
    { v: r.order_status, s: 5 },
    { v: r.product_name, s: 5 },
    { v: r.category, s: 5 },
    { v: r.quantity, s: 6 },
    { v: r.unit_price, s: 7 },
    { v: r.discount_pct / 100.0, s: 9 },
    { v: r.gross_revenue, s: 7 },
    { v: r.discount_amount, s: 7 },
    { v: r.net_revenue, s: 7 },
    { v: r.cogs, s: 7 },
    { v: r.gross_profit, s: 7 }
  ])
];

const sheets = [
  {
    name: 'Executive_KPIs',
    xml: renderSheetXml({ rows: execRows, colWidths: [28, 20, 20, 16, 20, 20], freezeRow: 0 })
  },
  {
    name: 'Monthly_Trends',
    xml: renderSheetXml({ rows: monthlySheetRows, colWidths: [14, 10, 12, 18, 18, 13, 18, 14, 14, 22], freezeRow: 2, autoFilterRef: `A2:J${monthlyRows.length + 2}` })
  },
  {
    name: 'Product_Performance',
    xml: renderSheetXml({ rows: productSheetRows, colWidths: [8, 12, 38, 22, 16, 12, 18, 18, 12, 14, 14, 18], freezeRow: 2, autoFilterRef: `A2:L${productPerf.length + 2}` })
  },
  {
    name: 'Customer_RFM_Segments',
    xml: renderSheetXml({ rows: customerSheetRows, colWidths: [24, 30, 16, 14, 15, 14, 14, 18, 18, 22], freezeRow: 0 })
  },
  {
    name: 'Regional_Targets',
    xml: renderSheetXml({ rows: regRows, colWidths: [20, 20, 20, 20, 18, 20, 20, 14], freezeRow: 0 })
  },
  {
    name: 'Sales_Data',
    xml: renderSheetXml({
      rows: salesSheetRows,
      colWidths: [15, 16, 13, 8, 10, 12, 16, 14, 16, 12, 36, 20, 10, 13, 12, 16, 16, 16, 15, 16],
      freezeRow: 1,
      autoFilterRef: `A1:T${lastDataRow}`
    })
  }
];

const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`;

const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
  <sheets>
    ${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`;

const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const zipEntries = [
  { name: '[Content_Types].xml', content: contentTypesXml },
  { name: '_rels/.rels', content: rootRelsXml },
  { name: 'xl/workbook.xml', content: workbookXml },
  { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
  { name: 'xl/styles.xml', content: STYLES_XML },
  ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, content: s.xml }))
];

const xlsxBuffer = buildZip(zipEntries);
fs.writeFileSync(XLSX_PATH, xlsxBuffer);
console.log(`Generated ${XLSX_PATH} (${(xlsxBuffer.length / 1024).toFixed(1)} KB, ${sheets.length} sheets, ${salesData.length} raw data rows)`);
db.close();
