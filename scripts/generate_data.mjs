import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('c:/final yr projects/Enterprise_Sales_Analytics_Dashboard/data');
fs.mkdirSync(DATA_DIR, { recursive: true });

// Deterministic Mulberry32 PRNG for reproducible enterprise analytics data
function createRng(seed = 20261201) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = createRng(42026);
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const pickWeighted = (items) => {
  const total = items.reduce((s, x) => s + x.weight, 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
};
const round2 = (n) => Math.round(n * 100) / 100;

function csvEscape(val) {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function writeCsv(filename, headers, rows) {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(','));
  }
  fs.writeFileSync(path.join(DATA_DIR, filename), lines.join('\n') + '\n', 'utf8');
  console.log(`Generated ${filename}: ${rows.length} rows`);
}

// 1. dim_regions
const regions = [
  {
    region_id: 'REG-NA',
    region_name: 'North America',
    sub_region: 'US & Canada',
    country: 'United States',
    currency: 'USD',
    regional_director: 'Sarah Jenkins',
    weight: 0.42,
    growth_factor: 1.0,
    cities: [
      ['New York', 'NY'], ['San Francisco', 'CA'], ['Chicago', 'IL'],
      ['Austin', 'TX'], ['Seattle', 'WA'], ['Boston', 'MA'], ['Toronto', 'ON']
    ]
  },
  {
    region_id: 'REG-EMEA',
    region_name: 'EMEA',
    sub_region: 'Western & Northern Europe',
    country: 'United Kingdom',
    currency: 'USD',
    regional_director: 'Marcus Vance',
    weight: 0.27,
    growth_factor: 1.05,
    cities: [
      ['London', 'LDN'], ['Frankfurt', 'HE'], ['Amsterdam', 'NH'],
      ['Paris', 'IDF'], ['Zurich', 'ZH'], ['Dublin', 'D']
    ]
  },
  {
    region_id: 'REG-APAC',
    region_name: 'APAC',
    sub_region: 'Asia-Pacific Hub',
    country: 'Singapore',
    currency: 'USD',
    regional_director: 'Priya Nair',
    weight: 0.21,
    growth_factor: 1.22, // fastest growing region
    cities: [
      ['Singapore', 'SG'], ['Tokyo', 'TYO'], ['Sydney', 'NSW'],
      ['Bengaluru', 'KA'], ['Seoul', 'SEL'], ['Melbourne', 'VIC']
    ]
  },
  {
    region_id: 'REG-LATAM',
    region_name: 'LATAM',
    sub_region: 'Latin America',
    country: 'Brazil',
    currency: 'USD',
    regional_director: 'Carlos Mendez',
    weight: 0.10,
    growth_factor: 0.88, // lagging slightly on targets
    cities: [
      ['Sao Paulo', 'SP'], ['Mexico City', 'CDMX'], ['Bogota', 'DC'],
      ['Santiago', 'RM'], ['Buenos Aires', 'CABA']
    ]
  }
];

writeCsv(
  'dim_regions.csv',
  ['region_id', 'region_name', 'sub_region', 'country', 'currency', 'regional_director'],
  regions.map(({ region_id, region_name, sub_region, country, currency, regional_director }) => ({
    region_id, region_name, sub_region, country, currency, regional_director
  }))
);

// 2. dim_date (2024-01-01 to 2026-11-30)
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dateRows = [];
const startDate = new Date(Date.UTC(2024, 0, 1));
const endDate = new Date(Date.UTC(2026, 10, 30)); // 2026-11-30

for (let d = new Date(startDate); d <= endDate; d.setUTCDate(d.getUTCDate() + 1)) {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const dow = d.getUTCDay();
  const fullDate = d.toISOString().slice(0, 10);
  const dateKey = Number(fullDate.replace(/-/g, ''));
  const quarter = Math.ceil(m / 3);
  const startOfYear = new Date(Date.UTC(y, 0, 1));
  const dayOfYear = Math.floor((d - startOfYear) / 86400000) + 1;
  const weekNum = Math.ceil((dayOfYear + startOfYear.getUTCDay()) / 7);
  // Fiscal year starts April (common enterprise calendar)
  const fiscalYear = m >= 4 ? `FY${y + 1}` : `FY${y}`;
  const fiscalMonth = m >= 4 ? m - 3 : m + 9;
  const fiscalQuarter = `FQ${Math.ceil(fiscalMonth / 3)}`;

  dateRows.push({
    date_key: dateKey,
    full_date: fullDate,
    year: y,
    quarter,
    quarter_label: `Q${quarter} ${y}`,
    month_num: m,
    month_name: MONTH_NAMES[m - 1],
    year_month: `${y}-${String(m).padStart(2, '0')}`,
    week_num: weekNum,
    day_of_week: DAY_NAMES[dow],
    is_weekend: dow === 0 || dow === 6 ? 1 : 0,
    fiscal_year: fiscalYear,
    fiscal_quarter: fiscalQuarter
  });
}

writeCsv(
  'dim_date.csv',
  [
    'date_key', 'full_date', 'year', 'quarter', 'quarter_label',
    'month_num', 'month_name', 'year_month', 'week_num',
    'day_of_week', 'is_weekend', 'fiscal_year', 'fiscal_quarter'
  ],
  dateRows
);

// 3. dim_products (40 realistic B2B/Retail Enterprise SKUs)
const productCatalog = [
  // Enterprise Hardware (high ticket, moderate margin)
  ['PRD-101', 'ProBook Enterprise 16" Workstation', 'Enterprise Hardware', 'Laptops', 'ApexTech', 920, 1499, 1.8],
  ['PRD-102', 'ProBook Ultra 14" Executive', 'Enterprise Hardware', 'Laptops', 'ApexTech', 810, 1349, 2.0],
  ['PRD-103', 'UltraWide 38" Curved Monitor', 'Enterprise Hardware', 'Displays', 'ViewCore', 440, 749, 2.2],
  ['PRD-104', 'Dual-4K USB-C Docking Station', 'Enterprise Hardware', 'Peripherals', 'LinkBridge', 115, 229, 3.0],
  ['PRD-105', 'RackServer X400 Compute Node', 'Enterprise Hardware', 'Servers', 'CoreGrid', 2450, 3899, 0.9],
  ['PRD-106', 'MeshWiFi 7 Enterprise AP (3-Pack)', 'Enterprise Hardware', 'Networking', 'NetPulse', 360, 629, 1.9],
  ['PRD-107', 'SmartBoard 65" Conference Display', 'Enterprise Hardware', 'Displays', 'ViewCore', 1680, 2499, 0.7],
  ['PRD-108', 'NVMe Thunderbolt 4TB Backup Array', 'Enterprise Hardware', 'Storage', 'CoreGrid', 310, 499, 1.5],
  ['PRD-109', 'Legacy BladeSwitch 24P (Clearance)', 'Enterprise Hardware', 'Networking', 'NetPulse', 490, 540, 0.8], // low margin SKU!
  ['PRD-110', 'StudioCam 4K AI Meeting Bar', 'Enterprise Hardware', 'Peripherals', 'LinkBridge', 280, 549, 1.7],

  // Cloud & Software (very high margin, strong recurring/license demand)
  ['PRD-201', 'NovaShield Endpoint Security (10-Seat)', 'Cloud & Software', 'Cybersecurity', 'NovaSoft', 95, 480, 2.8],
  ['PRD-202', 'DataPulse BI Analytics Suite (Annual)', 'Cloud & Software', 'Analytics', 'NovaSoft', 180, 1200, 2.3],
  ['PRD-203', 'CloudVault 5TB Team Backup Plan', 'Cloud & Software', 'Cloud Storage', 'SkySync', 65, 349, 2.7],
  ['PRD-204', 'FlowCRM Enterprise Seat Pack (5-User)', 'Cloud & Software', 'CRM & ERP', 'FlowWorks', 140, 890, 2.1],
  ['PRD-205', 'SignSecure eSignature Pro License', 'Cloud & Software', 'Productivity', 'NovaSoft', 42, 240, 3.1],
  ['PRD-206', 'DevOps CI/CD Pipeline Runner Pack', 'Cloud & Software', 'Developer Tools', 'SkySync', 110, 680, 1.6],
  ['PRD-207', 'ZeroTrust IAM Identity Gateway', 'Cloud & Software', 'Cybersecurity', 'NovaSoft', 155, 950, 1.8],
  ['PRD-208', 'CollabDesk Video & Team Suite', 'Cloud & Software', 'Productivity', 'FlowWorks', 58, 320, 2.5],

  // Office Furniture (mid-high ticket, higher shipping/return sensitivity)
  ['PRD-301', 'ErgoSpine Mesh Executive Chair', 'Office Furniture', 'Seating', 'FormaStudio', 210, 449, 2.3],
  ['PRD-302', 'AeroLift Electric Standing Desk 60"', 'Office Furniture', 'Desks', 'FormaStudio', 320, 649, 1.9],
  ['PRD-303', 'Acoustic Pod Solo Booth', 'Office Furniture', 'Pods & Booths', 'QuietSpace', 2100, 3499, 0.5],
  ['PRD-304', 'Modular Conference Table 10-Seat', 'Office Furniture', 'Tables', 'FormaStudio', 890, 1499, 0.7],
  ['PRD-305', 'Monitor Arm Dual Gas-Spring', 'Office Furniture', 'Accessories', 'ErgoMount', 48, 139, 2.8],
  ['PRD-306', 'Rolling Steel Pedestal Cabinet', 'Office Furniture', 'Storage', 'SteelCraft', 135, 249, 1.6],
  ['PRD-307', 'Glass Whiteboard 72x48 Magnetic', 'Office Furniture', 'Boards', 'QuietSpace', 195, 329, 1.4],
  ['PRD-308', 'Budget Task Chair Classic', 'Office Furniture', 'Seating', 'SteelCraft', 105, 139, 1.5], // high discount/return risk

  // Workplace Supplies (high volume, lower AOV, steady replenishment)
  ['PRD-401', 'LaserToner High-Yield Pack (CMYK)', 'Workplace Supplies', 'Printing', 'PrintMax', 115, 229, 2.6],
  ['PRD-402', 'Premium Copy Paper Case (10 Reams)', 'Workplace Supplies', 'Paper', 'EcoPrint', 28, 59, 3.8],
  ['PRD-403', 'Heavy-Duty Cross-Cut Shredder', 'Workplace Supplies', 'Machines', 'SecuriOffice', 110, 219, 1.4],
  ['PRD-404', 'Ergonomic Wireless Keyboard & Mouse', 'Workplace Supplies', 'Desk Tech', 'LinkBridge', 34, 89, 3.4],
  ['PRD-405', 'RFID Smart Badge Starter Kit (100)', 'Workplace Supplies', 'Security', 'SecuriOffice', 68, 159, 1.8],
  ['PRD-406', 'Thermal Shipping Label Printer Pro', 'Workplace Supplies', 'Shipping', 'PrintMax', 88, 189, 1.7],
  ['PRD-407', 'SurgeGuard 12-Outlet UPS Battery', 'Workplace Supplies', 'Power', 'CoreGrid', 92, 179, 2.0],
  ['PRD-408', 'Executive Presentation Binder Box', 'Workplace Supplies', 'Binding', 'EcoPrint', 18, 45, 2.4]
];

const products = productCatalog.map(([product_id, product_name, category, sub_category, brand, unit_cost, unit_price, weight]) => ({
  product_id,
  product_name,
  category,
  sub_category,
  brand,
  unit_cost,
  unit_price,
  standard_margin_pct: round2(((unit_price - unit_cost) / unit_price) * 100),
  weight
}));

writeCsv(
  'dim_products.csv',
  ['product_id', 'product_name', 'category', 'sub_category', 'brand', 'unit_cost', 'unit_price', 'standard_margin_pct'],
  products
);

// 4. dim_customers (520 customers)
const segments = [
  { segment: 'Enterprise', weight: 0.22, loyalty_probs: ['Platinum', 'Gold'], max_discount: 0.15, qty_range: [2, 8] },
  { segment: 'Mid-Market', weight: 0.30, loyalty_probs: ['Gold', 'Silver'], max_discount: 0.12, qty_range: [1, 5] },
  { segment: 'SMB', weight: 0.32, loyalty_probs: ['Silver', 'Bronze'], max_discount: 0.10, qty_range: [1, 3] },
  { segment: 'Consumer', weight: 0.16, loyalty_probs: ['Bronze', 'Standard'], max_discount: 0.08, qty_range: [1, 2] }
];

const firstNames = ['Ava', 'Liam', 'Sophia', 'Noah', 'Maya', 'Ethan', 'Elena', 'Lucas', 'Chloe', 'Arjun', 'Hana', 'Mateo', 'Olivia', 'Daniel', 'Zara', 'Ryan', 'Nadia', 'Leo', 'Claire', 'Kabir'];
const lastNames = ['Patel', 'Smith', 'Garcia', 'Kim', 'Muller', 'Silva', 'Chen', 'Johnson', 'Williams', 'Tanaka', 'Ali', 'Rossi', 'Brown', 'Fernandez', 'Singh', 'Kowalski', 'Lee', 'Walker'];
const companyPrefixes = ['Apex', 'Vertex', 'Nimbus', 'Horizon', 'Summit', 'Atlas', 'Vanguard', 'Meridian', 'Pinnacle', 'Solstice', 'Zenith', 'Cobalt', 'Vector', 'Beacon', 'Stratos', 'Catalyst'];
const companySuffixes = ['Systems', 'Logistics', 'Health', 'Holdings', 'Technologies', 'Retail', 'Industries', 'Partners', 'Labs', 'Group', 'Solutions', 'Dynamics'];
const accountManagers = ['Elena Rostova', 'David Chen', 'Rachel Green', 'Omar Farooq', 'Hannah Abbott', 'Victor Alvarez'];

const customers = [];
for (let i = 1; i <= 520; i++) {
  const segObj = pickWeighted(segments);
  const regObj = pickWeighted(regions);
  const [city, state] = pick(regObj.cities);
  const isConsumer = segObj.segment === 'Consumer';
  const personName = `${pick(firstNames)} ${pick(lastNames)}`;
  const customerName = isConsumer
    ? personName
    : `${pick(companyPrefixes)} ${pick(companySuffixes)} #${String(i).padStart(3, '0')}`;
  const signupYear = pickWeighted([
    { y: 2022, weight: 0.25 },
    { y: 2023, weight: 0.30 },
    { y: 2024, weight: 0.25 },
    { y: 2025, weight: 0.15 },
    { y: 2026, weight: 0.05 }
  ]).y;
  const signupMonth = signupYear === 2026 ? randInt(1, 10) : randInt(1, 12);
  const signupDay = randInt(1, 28);
  const signupDate = `${signupYear}-${String(signupMonth).padStart(2, '0')}-${String(signupDay).padStart(2, '0')}`;
  const loyaltyTier = pick(segObj.loyalty_probs);

  customers.push({
    customer_id: `CUST-${String(1000 + i)}`,
    customer_name: customerName,
    segment: segObj.segment,
    loyalty_tier: loyaltyTier,
    region_id: regObj.region_id,
    city,
    state,
    signup_date: signupDate,
    account_manager: isConsumer ? 'Self-Service' : pick(accountManagers),
    _segObj: segObj,
    _regObj: regObj
  });
}

writeCsv(
  'dim_customers.csv',
  ['customer_id', 'customer_name', 'segment', 'loyalty_tier', 'region_id', 'city', 'state', 'signup_date', 'account_manager'],
  customers
);

// 5. fact_sales_orders (~4,800 orders, ~9,600 line items across 2024-01-01 to 2026-11-30)
const channels = [
  { name: 'Direct Sales', weight: 0.36 },
  { name: 'Online Portal', weight: 0.34 },
  { name: 'Partner Channel', weight: 0.19 },
  { name: 'Retail Store', weight: 0.11 }
];

// Monthly seasonality & YoY growth multipliers
const monthSeasonality = [0.78, 0.82, 0.96, 0.92, 0.98, 1.08, 0.94, 0.96, 1.12, 1.15, 1.28, 1.32];
const yearMultipliers = { 2024: 1.0, 2025: 1.18, 2026: 1.36 };

const orderRows = [];
const flatRows = [];
let orderSeq = 10000;
let lineSeq = 1;

// Generate daily orders scaled by date seasonality & YoY growth
for (const dt of dateRows) {
  const mIdx = dt.month_num - 1;
  const baseOrdersPerDay = dt.is_weekend ? 2.4 : 5.2;
  const expected = baseOrdersPerDay * monthSeasonality[mIdx] * yearMultipliers[dt.year];
  const numOrders = Math.max(1, Math.round(expected + (rand() - 0.5) * 3));

  for (let o = 0; o < numOrders; o++) {
    // Pick a customer whose signup_date <= order date
    let cust = pick(customers);
    if (cust.signup_date > dt.full_date) {
      // fallback to an older customer
      cust = customers[randInt(0, 280)];
      if (cust.signup_date > dt.full_date) continue;
    }

    // Regional growth bias (APAC grows faster in 2025-2026)
    if (cust.region_id === 'REG-APAC' && dt.year >= 2025 && rand() < 0.18) {
      // boost APAC likelihood slightly
    } else if (cust.region_id === 'REG-LATAM' && dt.year === 2026 && rand() < 0.12) {
      continue;
    }

    orderSeq++;
    const orderId = `ORD-${dt.year}-${String(orderSeq).padStart(5, '0')}`;
    const channel = cust._segObj.segment === 'Enterprise'
      ? pickWeighted([
          { name: 'Direct Sales', weight: 0.58 },
          { name: 'Partner Channel', weight: 0.28 },
          { name: 'Online Portal', weight: 0.14 }
        ]).name
      : cust._segObj.segment === 'Consumer'
        ? pickWeighted([
            { name: 'Online Portal', weight: 0.62 },
            { name: 'Retail Store', weight: 0.38 }
          ]).name
        : pickWeighted(channels).name;

    const shipLagDays = channel === 'Online Portal' ? randInt(1, 4) : channel === 'Retail Store' ? 0 : randInt(2, 6);
    const orderDateObj = new Date(dt.full_date + 'T00:00:00Z');
    const shipDateObj = new Date(orderDateObj.getTime() + shipLagDays * 86400000);
    const shipDate = shipDateObj.toISOString().slice(0, 10);

    // Order status
    const statusRoll = rand();
    let orderStatus = 'Delivered';
    if (dt.full_date >= '2026-11-24' && statusRoll < 0.35) {
      orderStatus = 'Shipped';
    } else if (statusRoll < 0.042) {
      orderStatus = 'Returned';
    } else if (statusRoll < 0.062) {
      orderStatus = 'Cancelled';
    }

    const lineCount = cust._segObj.segment === 'Enterprise' ? randInt(1, 4) : randInt(1, 3);
    const usedProds = new Set();

    for (let l = 0; l < lineCount; l++) {
      let prod = pickWeighted(products);
      if (usedProds.has(prod.product_id)) prod = pickWeighted(products);
      if (usedProds.has(prod.product_id)) continue;
      usedProds.add(prod.product_id);

      // Higher return propensity for Budget Task Chair & Legacy BladeSwitch
      let lineStatus = orderStatus;
      if (lineStatus === 'Delivered' && (prod.product_id === 'PRD-308' || prod.product_id === 'PRD-109') && rand() < 0.07) {
        lineStatus = 'Returned';
      }

      const [minQ, maxQ] = cust._segObj.qty_range;
      const quantity = prod.category === 'Workplace Supplies' ? randInt(minQ + 1, maxQ + 5) : randInt(minQ, maxQ);

      // Discount logic: Q4 promos + LATAM/clearance extra discounting
      let discountPct = 0;
      const discRoll = rand();
      if (discRoll < 0.45) {
        discountPct = 0;
      } else if (discRoll < 0.80) {
        discountPct = pick([0.05, 0.08, 0.10]);
      } else {
        discountPct = pick([0.12, 0.15, 0.18, 0.20]);
      }
      if (cust.region_id === 'REG-LATAM' && discountPct > 0) discountPct = Math.min(0.25, discountPct + 0.05);
      if (prod.product_id === 'PRD-109' || prod.product_id === 'PRD-308') discountPct = Math.max(discountPct, 0.15);

      const grossRevenue = round2(quantity * prod.unit_price);
      const discountAmount = round2(grossRevenue * discountPct);
      const netRevenue = round2(grossRevenue - discountAmount);
      const cogs = round2(quantity * prod.unit_cost);
      const shippingCost = prod.category === 'Cloud & Software'
        ? 0
        : round2((prod.category === 'Office Furniture' ? 35 : 14) + quantity * 3.5);
      const grossProfit = round2(netRevenue - cogs - (lineStatus === 'Cancelled' ? 0 : shippingCost * 0.35));

      const row = {
        order_line_id: `OL-${String(lineSeq++).padStart(6, '0')}`,
        order_id: orderId,
        order_date: dt.full_date,
        date_key: dt.date_key,
        ship_date: shipDate,
        customer_id: cust.customer_id,
        product_id: prod.product_id,
        region_id: cust.region_id,
        sales_channel: channel,
        order_status: lineStatus,
        quantity,
        unit_price: prod.unit_price,
        discount_pct: round2(discountPct * 100),
        gross_revenue: grossRevenue,
        discount_amount: discountAmount,
        net_revenue: netRevenue,
        cogs,
        shipping_cost: shippingCost,
        gross_profit: grossProfit
      };
      orderRows.push(row);

      flatRows.push({
        ...row,
        year: dt.year,
        quarter_label: dt.quarter_label,
        year_month: dt.year_month,
        customer_name: cust.customer_name,
        segment: cust.segment,
        loyalty_tier: cust.loyalty_tier,
        region_name: cust._regObj.region_name,
        city: cust.city,
        product_name: prod.product_name,
        category: prod.category,
        sub_category: prod.sub_category,
        brand: prod.brand
      });
    }
  }
}

writeCsv(
  'fact_sales_orders.csv',
  [
    'order_line_id', 'order_id', 'order_date', 'date_key', 'ship_date',
    'customer_id', 'product_id', 'region_id', 'sales_channel', 'order_status',
    'quantity', 'unit_price', 'discount_pct', 'gross_revenue', 'discount_amount',
    'net_revenue', 'cogs', 'shipping_cost', 'gross_profit'
  ],
  orderRows
);

writeCsv(
  'enterprise_sales_flat.csv',
  [
    'order_line_id', 'order_id', 'order_date', 'year', 'quarter_label', 'year_month',
    'ship_date', 'customer_id', 'customer_name', 'segment', 'loyalty_tier',
    'region_id', 'region_name', 'city', 'sales_channel', 'order_status',
    'product_id', 'product_name', 'category', 'sub_category', 'brand',
    'quantity', 'unit_price', 'discount_pct', 'gross_revenue', 'discount_amount',
    'net_revenue', 'cogs', 'shipping_cost', 'gross_profit'
  ],
  flatRows
);

// 6. fact_sales_targets (Monthly targets by Region & Category derived realistically from baseline)
const actualBuckets = new Map();
for (const r of flatRows) {
  if (r.order_status === 'Cancelled' || r.order_status === 'Returned') continue;
  const key = `${r.year_month}|${r.region_id}|${r.category}`;
  actualBuckets.set(key, (actualBuckets.get(key) || 0) + r.net_revenue);
}

const targetRows = [];
const categories = ['Enterprise Hardware', 'Cloud & Software', 'Office Furniture', 'Workplace Supplies'];
const uniqueYearMonths = [...new Set(dateRows.map((d) => d.year_month))];

for (const ym of uniqueYearMonths) {
  for (const reg of regions) {
    for (const cat of categories) {
      const actual = actualBuckets.get(`${ym}|${reg.region_id}|${cat}`) || 0;
      // Set realistic stretch targets: APAC beats targets (~0.91 ratio), LATAM misses (~1.16 ratio), NA/EMEA close (~0.97-1.02)
      let ratio = 0.98 + (rand() - 0.5) * 0.08;
      if (reg.region_id === 'REG-APAC') ratio = 0.89 + (rand() - 0.5) * 0.06;
      if (reg.region_id === 'REG-LATAM') ratio = 1.14 + (rand() - 0.5) * 0.08;
      const targetRevenue = round2(Math.max(2500, actual * ratio));
      const targetProfit = round2(targetRevenue * (cat === 'Cloud & Software' ? 0.72 : cat === 'Enterprise Hardware' ? 0.34 : 0.42));
      targetRows.push({
        target_id: `TGT-${ym.replace('-', '')}-${reg.region_id.replace('REG-', '')}-${cat.slice(0, 3).toUpperCase()}`,
        year_month: ym,
        region_id: reg.region_id,
        category: cat,
        target_revenue: targetRevenue,
        target_profit: targetProfit
      });
    }
  }
}

writeCsv(
  'fact_sales_targets.csv',
  ['target_id', 'year_month', 'region_id', 'category', 'target_revenue', 'target_profit'],
  targetRows
);
