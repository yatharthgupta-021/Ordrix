const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getDbConfig } = require('./db');
const { seedScaleData } = require('./seedScale');

const DB_DIR = path.resolve(__dirname, '../../database');

const TABLES = [
  'CUSTOMER',
  'CUSTOMER_PHONE',
  'ADDRESS',
  'RESTAURANT',
  'RESTAURANT_CUISINE',
  'FOOD_ITEM',
  'DELIVERY_PARTNER',
  'ORDERS',
  'ORDER_ITEMS',
  'PAYMENT',
  'ORDER_STATUS_HISTORY',
  'DELIVERY_TRACKING',
  'DELIVERY_VERIFICATION',
  'FEEDBACK',
  'COMPLAINT',
];

async function getRowSummary(conn) {
  const counts = {};
  let totalRows = 0;
  for (const t of TABLES) {
    const [rows] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${t}\``);
    counts[t] = rows[0].cnt;
    totalRows += rows[0].cnt;
  }
  const [mismatchRows] = await conn.query(
    "SELECT COUNT(*) AS cnt FROM DELIVERY_VERIFICATION WHERE address_match_status = 'MISMATCH'"
  );
  return {
    counts,
    totalRows,
    orders: counts.ORDERS,
    mismatches: mismatchRows[0].cnt,
  };
}

/**
 * Sets up FOOD_DELIVERY_DB for the requested tier ('compact' | 'large' | 'scale').
 */
async function setupDatabase(tier = 'scale') {
  const normalized = ['compact', 'large', 'scale'].includes(tier) ? tier : 'scale';
  const baseCfg = getDbConfig(false);
  const conn = await mysql.createConnection({
    ...baseCfg,
    multipleStatements: true,
  });

  try {
    const schemaSql = fs.readFileSync(path.join(DB_DIR, 'schema.sql'), 'utf8');
    await conn.query(schemaSql);

    const compactSql = fs.readFileSync(path.join(DB_DIR, 'seed_compact.sql'), 'utf8');
    await conn.query(compactSql);

    if (normalized === 'large') {
      const largeSql = fs.readFileSync(path.join(DB_DIR, 'seed_large.sql'), 'utf8');
      await conn.query(largeSql);
    } else if (normalized === 'scale') {
      await seedScaleData(conn);
    }

    // Apply triggers AFTER seeding so triggers do not duplicate historical ORDER_STATUS_HISTORY rows
    const triggersRaw = fs.readFileSync(path.join(DB_DIR, 'triggers.sql'), 'utf8');
    const triggerStatements = triggersRaw
      .split('-- TRIGGER_SPLIT')
      .map((s) => s.trim())
      .filter(Boolean);

    await conn.query('USE FOOD_DELIVERY_DB');
    for (const stmt of triggerStatements) {
      await conn.query(stmt);
    }

    const summary = await getRowSummary(conn);
    return { tier: normalized, ...summary };
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  const tier = process.argv[2] || 'scale';
  setupDatabase(tier)
    .then((summary) => {
      console.log(`FOOD_DELIVERY_DB initialized [${summary.tier.toUpperCase()}]`);
      console.table(summary.counts);
      console.log(`Total Rows: ${summary.totalRows} | Orders: ${summary.orders} | Mismatches: ${summary.mismatches}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database setup failed:', err.sqlMessage || err.message);
      process.exit(1);
    });
}

module.exports = {
  setupDatabase,
  TABLES,
};
