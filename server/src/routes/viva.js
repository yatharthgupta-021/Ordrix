const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');
const { setupDatabase, TABLES } = require('../setupDb');

const router = express.Router();

const REPORT_QUERIES = [
  {
    id: 'Q1',
    title: 'Active Restaurants Directory',
    category: 'Projection & Filtering',
    relations: ['RESTAURANT'],
    objective: 'List all active partner restaurants ordered by highest rating and name.',
    expectedCompactRows: 4,
    sql: `SELECT restaurant_id, restaurant_name, location, opening_time, closing_time, rating
FROM RESTAURANT
WHERE is_active = TRUE
ORDER BY rating DESC, restaurant_name ASC;`,
  },
  {
    id: 'Q2',
    title: 'Available Vegetarian Menu Items Under ₹200',
    category: 'Multi-Predicate Filter',
    relations: ['FOOD_ITEM'],
    objective: 'Find affordable, currently available vegetarian dishes priced strictly below ₹200.',
    expectedCompactRows: 6,
    sql: `SELECT item_id, item_name, category, price
FROM FOOD_ITEM
WHERE is_veg = TRUE AND availability_status = 'AVAILABLE' AND price < 200.00
ORDER BY price ASC;`,
  },
  {
    id: 'Q3',
    title: 'Unresolved Customer Complaints Queue',
    category: 'Set Membership',
    relations: ['COMPLAINT'],
    objective: 'Retrieve all OPEN or IN_PROGRESS customer support tickets ordered newest first.',
    expectedCompactRows: 2,
    sql: `SELECT complaint_id, order_id, issue_type, complaint_status, created_at
FROM COMPLAINT
WHERE complaint_status IN ('OPEN', 'IN_PROGRESS')
ORDER BY created_at DESC;`,
  },
  {
    id: 'Q4',
    title: 'Delivered Orders with Customer, Restaurant & Address Details',
    category: '4-Table Inner Join',
    relations: ['ORDERS', 'CUSTOMER', 'RESTAURANT', 'ADDRESS'],
    objective: 'Produce a complete dispatch summary for every fulfilled order across 4 normalized tables.',
    expectedCompactRows: 6,
    sql: `SELECT o.order_id, CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
       r.restaurant_name, a.street AS delivery_address, a.pincode, o.total_amount
FROM ORDERS o
JOIN CUSTOMER c ON o.customer_id = c.customer_id
JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
JOIN ADDRESS a ON o.address_id = a.address_id
WHERE o.order_status = 'DELIVERED'
ORDER BY o.order_id ASC;`,
  },
  {
    id: 'Q5',
    title: 'Itemized Order Breakdown for a Customer (Priya Raman)',
    category: 'Line-Item Join',
    relations: ['CUSTOMER', 'ORDERS', 'ORDER_ITEMS', 'FOOD_ITEM'],
    objective: 'Inspect every dish, quantity, unit price, and line subtotal ordered by Priya Raman.',
    expectedCompactRows: 4,
    sql: `SELECT o.order_id, o.order_date, fi.item_name, oi.quantity, oi.unit_price, oi.subtotal
FROM CUSTOMER c
JOIN ORDERS o ON c.customer_id = o.customer_id
JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
JOIN FOOD_ITEM fi ON oi.item_id = fi.item_id
WHERE c.first_name = 'Priya' AND c.last_name = 'Raman'
ORDER BY o.order_id ASC, oi.order_item_id ASC;`,
  },
  {
    id: 'Q6',
    title: 'Delivery Partner Verification & OTP Audit Log',
    category: 'Verification Join',
    relations: ['ORDERS', 'DELIVERY_TRACKING', 'DELIVERY_PARTNER', 'DELIVERY_VERIFICATION'],
    objective: 'Audit delivery partner vehicle, tracking status, OTP handoff, and geo-fence match outcome.',
    expectedCompactRows: 6,
    sql: `SELECT o.order_id, dp.partner_name, dp.vehicle_number, dt.tracking_status,
       dv.otp_code, dv.address_match_status, dv.verified_at
FROM ORDERS o
JOIN DELIVERY_TRACKING dt ON o.order_id = dt.order_id
JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
JOIN DELIVERY_VERIFICATION dv ON dt.tracking_id = dv.tracking_id
ORDER BY o.order_id ASC;`,
  },
  {
    id: 'Q7',
    title: 'Order Lifecycle Progression & Fulfillment Duration Summary',
    category: 'Temporal Aggregation',
    relations: ['ORDERS', 'CUSTOMER', 'RESTAURANT', 'ORDER_STATUS_HISTORY'],
    objective: 'Compute status update counts and total elapsed minutes per order from status history.',
    expectedCompactRows: 5,
    sql: `SELECT o.order_id, CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
       r.restaurant_name, o.order_status AS current_status,
       COUNT(osh.history_id) AS updates, MIN(osh.updated_at) AS placed_at,
       MAX(osh.updated_at) AS last_update_at,
       TIMESTAMPDIFF(MINUTE, MIN(osh.updated_at), MAX(osh.updated_at)) AS elapsed_mins
FROM ORDERS o
JOIN CUSTOMER c ON o.customer_id = c.customer_id
JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
JOIN ORDER_STATUS_HISTORY osh ON o.order_id = osh.order_id
GROUP BY o.order_id, c.first_name, c.last_name, r.restaurant_name, o.order_status
ORDER BY elapsed_mins DESC, o.order_id ASC;`,
  },
  {
    id: 'Q8',
    title: 'Wrong-Address Delivery Incident Investigation',
    category: '8-Table Forensic Join',
    relations: [
      'DELIVERY_VERIFICATION',
      'DELIVERY_TRACKING',
      'DELIVERY_PARTNER',
      'ORDERS',
      'CUSTOMER',
      'ADDRESS',
      'COMPLAINT',
      'FEEDBACK',
    ],
    objective: 'Trace MISMATCH deliveries across intended address, drop GPS, rider, complaint, and delivery rating.',
    expectedCompactRows: 1,
    sql: `SELECT o.order_id, CONCAT(c.first_name, ' ', c.last_name) AS customer,
       dp.partner_name AS partner, a.street AS intended_address,
       dt.current_location AS drop_location,
       CONCAT(dv.delivered_lat, ', ', dv.delivered_lng) AS drop_gps,
       dv.address_match_status AS match_status, cp.issue_type,
       cp.complaint_status AS status, f.delivery_rating AS deliv_rating
FROM DELIVERY_VERIFICATION dv
JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
JOIN ORDERS o ON dt.order_id = o.order_id
JOIN CUSTOMER c ON o.customer_id = c.customer_id
JOIN ADDRESS a ON o.address_id = a.address_id
LEFT JOIN COMPLAINT cp ON o.order_id = cp.order_id
LEFT JOIN FEEDBACK f ON o.order_id = f.order_id
WHERE dv.address_match_status = 'MISMATCH';`,
  },
  {
    id: 'Q9',
    title: 'Restaurant Revenue, Cuisine Portfolio & Performance Ranking',
    category: 'Correlated Subqueries & Aggregation',
    relations: ['RESTAURANT', 'RESTAURANT_CUISINE', 'ORDERS', 'PAYMENT', 'FEEDBACK'],
    objective: 'Rank restaurants by settled revenue alongside cuisine tags, AOV, and correlated food rating.',
    expectedCompactRows: 4,
    sql: `SELECT r.restaurant_name,
       (SELECT GROUP_CONCAT(DISTINCT cuisine_type ORDER BY cuisine_type)
        FROM RESTAURANT_CUISINE
        WHERE restaurant_id = r.restaurant_id) AS cuisines,
       COUNT(DISTINCT o.order_id) AS paid_orders,
       ROUND(SUM(p.amount), 2) AS total_revenue,
       ROUND(AVG(p.amount), 2) AS avg_order_value,
       (SELECT ROUND(AVG(f.rating), 2)
        FROM FEEDBACK f
        JOIN ORDERS o2 ON f.order_id = o2.order_id
        JOIN PAYMENT p2 ON o2.order_id = p2.order_id
        WHERE o2.restaurant_id = r.restaurant_id
          AND p2.payment_status = 'SUCCESS') AS avg_food_rating
FROM RESTAURANT r
JOIN ORDERS o ON r.restaurant_id = o.restaurant_id
JOIN PAYMENT p ON o.order_id = p.order_id
WHERE p.payment_status = 'SUCCESS'
GROUP BY r.restaurant_id, r.restaurant_name
ORDER BY total_revenue DESC;`,
  },
  {
    id: 'Q10',
    title: 'High-Value Customers Exceeding Average Platform Spend',
    category: 'Nested Subquery + HAVING',
    relations: ['CUSTOMER', 'ORDERS', 'PAYMENT', 'CUSTOMER_PHONE'],
    objective: 'Identify VIP customers whose settled spend exceeds the average customer spend on the platform.',
    expectedCompactRows: 2,
    sql: `SELECT c.customer_id, CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
       COUNT(DISTINCT o.order_id) AS paid_orders,
       ROUND(SUM(p.amount), 2) AS total_spent,
       (SELECT COUNT(*) FROM CUSTOMER_PHONE cp WHERE cp.customer_id = c.customer_id) AS registered_phones
FROM CUSTOMER c
JOIN ORDERS o ON c.customer_id = o.customer_id
JOIN PAYMENT p ON o.order_id = p.order_id
WHERE p.payment_status = 'SUCCESS'
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING SUM(p.amount) > (
    SELECT AVG(cust_total)
    FROM (
        SELECT SUM(p2.amount) AS cust_total
        FROM ORDERS o2
        JOIN PAYMENT p2 ON o2.order_id = p2.order_id
        WHERE p2.payment_status = 'SUCCESS'
        GROUP BY o2.customer_id
    ) AS customer_spend
)
ORDER BY total_spent DESC;`,
  },
];

const QUERY_MAP = new Map(REPORT_QUERIES.map((q) => [q.id, q]));

router.get('/queries', async (req, res) => {
  sendSuccess(req, res, REPORT_QUERIES);
});

router.post('/queries/:id/run', async (req, res, next) => {
  try {
    const qId = String(req.params.id).toUpperCase();
    const qDef = QUERY_MAP.get(qId);
    if (!qDef) {
      throw createHttpError(404, `Query ${qId} not found`, 'NOT_FOUND');
    }

    const start = performance.now();
    const rows = await req.dbQuery(qDef.sql);
    const executionMs = Number((performance.now() - start).toFixed(2));

    let explainRows = null;
    if (req.body?.explain) {
      explainRows = await req.dbQuery(`EXPLAIN ${qDef.sql.replace(/;+\s*$/, '')}`);
    }

    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

    sendSuccess(req, res, {
      id: qDef.id,
      title: qDef.title,
      sql: qDef.sql,
      executionMs,
      rowCount: rows.length,
      columns,
      rows,
      explainRows,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/schema-summary', async (req, res, next) => {
  try {
    const selectParts = TABLES.map((t) => `(SELECT COUNT(*) FROM \`${t}\`) AS \`${t}\``).join(', ');
    const [row] = await req.dbQuery(`SELECT ${selectParts}`);
    const counts = {};
    let totalRows = 0;
    for (const t of TABLES) {
      const cnt = Number(row?.[t] || 0);
      counts[t] = cnt;
      totalRows += cnt;
    }
    const orderCount = counts.ORDERS || 0;
    const datasetTier = orderCount <= 15 ? 'COMPACT' : orderCount <= 60 ? 'STANDARD' : 'SCALE';

    sendSuccess(req, res, {
      counts,
      totalRows,
      orderCount,
      datasetTier,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/custom-sql', async (req, res, next) => {
  try {
    const rawSql = String(req.body?.sql || '').trim();
    if (!rawSql) {
      throw createHttpError(400, 'SQL statement cannot be empty');
    }

    // Strip single trailing semicolon for safe single-statement execution
    const cleaned = rawSql.replace(/;+\s*$/, '');
    if (cleaned.includes(';')) {
      throw createHttpError(400, 'Multiple SQL statements are not allowed in SQL Console');
    }

    if (!/^(SELECT|SHOW|DESCRIBE|DESC|EXPLAIN|WITH)\b/i.test(cleaned)) {
      throw createHttpError(
        400,
        'SQL Console executes read-only SELECT, WITH, SHOW, DESCRIBE, or EXPLAIN statements. Use Entity CRUD or Constraint Tester for mutations.'
      );
    }

    const start = performance.now();
    const rows = await req.dbQuery(cleaned);
    const executionMs = Number((performance.now() - start).toFixed(2));
    const list = Array.isArray(rows) ? rows : [];
    const columns = list.length > 0 ? Object.keys(list[0]) : [];

    sendSuccess(req, res, {
      sql: rawSql,
      executionMs,
      rowCount: list.length,
      columns,
      rows: list,
    });
  } catch (err) {
    next(err);
  }
});

const CONSTRAINT_TESTS = {
  'unique-email': {
    title: 'UNIQUE Email Constraint (CUSTOMER.email)',
    expectedCode: 'ER_DUP_ENTRY',
    expectedErrno: 1062,
    sql: `INSERT INTO CUSTOMER (first_name, last_name, dob, age, email, password_hash)
VALUES ('Duplicate', 'User', '1998-01-01', 28, 'priya.raman@example.com', 'hash_test')`,
  },
  'unique-feedback': {
    title: 'UNIQUE Feedback per Order (FEEDBACK.order_id)',
    expectedCode: 'ER_DUP_ENTRY',
    expectedErrno: 1062,
    sql: `INSERT INTO FEEDBACK (order_id, rating, comments, delivery_rating)
VALUES (1, 5, 'Duplicate feedback attempt on Order #1', 5)`,
  },
  'fk-delete-customer': {
    title: 'FOREIGN KEY Restrict Delete (CUSTOMER -> ORDERS)',
    expectedCode: 'ER_ROW_IS_REFERENCED_2',
    expectedErrno: 1451,
    sql: `DELETE FROM CUSTOMER WHERE customer_id = 1`,
  },
  'check-negative-price': {
    title: 'CHECK Constraint Positive Price (FOOD_ITEM.price > 0)',
    expectedCode: 'ER_CHECK_CONSTRAINT_VIOLATED',
    expectedErrno: 3819,
    sql: `INSERT INTO FOOD_ITEM (restaurant_id, item_name, description, price, category, is_veg)
VALUES (1, 'Invalid Item', 'Negative price violation test', -50.00, 'STARTER', TRUE)`,
  },
};

router.post('/constraints/:testId', async (req, res, next) => {
  const testId = req.params.testId;
  const testDef = CONSTRAINT_TESTS[testId];
  if (!testDef) {
    return next(createHttpError(404, `Constraint test "${testId}" not found`, 'NOT_FOUND'));
  }

  try {
    await req.dbTransaction(async (tx) => {
      await tx.query(testDef.sql);
      throw createHttpError(500, 'Expected MySQL constraint violation did not occur');
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/switch-dataset', async (req, res, next) => {
  try {
    const tier = String(req.body?.tier || 'scale').toLowerCase();
    if (!['compact', 'large', 'scale'].includes(tier)) {
      throw createHttpError(400, "Dataset tier must be 'compact', 'large', or 'scale'");
    }
    const summary = await setupDatabase(tier);
    sendSuccess(req, res, summary);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
