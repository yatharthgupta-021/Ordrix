const express = require('express');
const cors = require('cors');
const { attachSqlSpy, sendSuccess } = require('./db');
const { errorHandler } = require('./middleware/errorHandler');

const dashboardRoutes = require('./routes/dashboard');
const storefrontRoutes = require('./routes/storefront');
const trackingRoutes = require('./routes/tracking');
const verificationRoutes = require('./routes/verification');
const entitiesRoutes = require('./routes/entities');
const supportRoutes = require('./routes/support');
const vivaRoutes = require('./routes/viva');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(attachSqlSpy);

app.get('/', (req, res) => {
  res.json({
    ok: true,
    service: 'DelivOS API',
    database: 'FOOD_DELIVERY_DB',
    frontend: 'http://localhost:5173',
    health: '/api/health',
  });
});

app.get('/api/health', async (req, res, next) => {
  try {
    const dbCheck = await req.dbQuery('SELECT DATABASE() AS db, VERSION() AS version');
    const countRows = await req.dbQuery(`
      SELECT
        (SELECT COUNT(*) FROM ORDERS) AS orderCount,
        (SELECT COUNT(*) FROM CUSTOMER) +
        (SELECT COUNT(*) FROM CUSTOMER_PHONE) +
        (SELECT COUNT(*) FROM ADDRESS) +
        (SELECT COUNT(*) FROM RESTAURANT) +
        (SELECT COUNT(*) FROM RESTAURANT_CUISINE) +
        (SELECT COUNT(*) FROM FOOD_ITEM) +
        (SELECT COUNT(*) FROM DELIVERY_PARTNER) +
        (SELECT COUNT(*) FROM ORDERS) +
        (SELECT COUNT(*) FROM ORDER_ITEMS) +
        (SELECT COUNT(*) FROM PAYMENT) +
        (SELECT COUNT(*) FROM ORDER_STATUS_HISTORY) +
        (SELECT COUNT(*) FROM DELIVERY_TRACKING) +
        (SELECT COUNT(*) FROM DELIVERY_VERIFICATION) +
        (SELECT COUNT(*) FROM FEEDBACK) +
        (SELECT COUNT(*) FROM COMPLAINT) AS totalRows
    `);
    const ordersCount = Number(countRows[0]?.orderCount || 0);
    const datasetTier = ordersCount <= 15 ? 'COMPACT' : ordersCount <= 60 ? 'STANDARD' : 'SCALE';

    sendSuccess(req, res, {
      status: 'CONNECTED',
      database: dbCheck[0]?.db || process.env.DB_NAME || 'FOOD_DELIVERY_DB',
      mysqlVersion: dbCheck[0]?.version || '8.0',
      totalRows: Number(countRows[0]?.totalRows || 0),
      orderCount: ordersCount,
      datasetTier,
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/dashboard', dashboardRoutes);
app.use('/api/storefront', storefrontRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/entities', entitiesRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/viva', vivaRoutes);

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} not found` },
    _sqlLogs: req.sqlLogs || [],
  });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`PULSEBITE OPS API listening on http://127.0.0.1:${PORT}`);
});
