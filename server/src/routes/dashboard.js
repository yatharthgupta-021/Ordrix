const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');

const router = express.Router();

const RANGE_DAYS = {
  '7D': 7,
  '30D': 30,
  '90D': 90,
  ALL: null,
};

router.get('/overview', async (req, res, next) => {
  try {
    const rangeKey = String(req.query.range || '90D').toUpperCase();
    const days = Object.prototype.hasOwnProperty.call(RANGE_DAYS, rangeKey)
      ? RANGE_DAYS[rangeKey]
      : 90;

    const maxDateRows = await req.dbQuery('SELECT MAX(order_date) AS maxDate FROM ORDERS');
    const maxDate = maxDateRows[0]?.maxDate || '2026-12-14 23:59:59';

    const dateFilter = days ? 'o.order_date >= DATE_SUB(?, INTERVAL ? DAY)' : '1=1';
    const dateParams = days ? [maxDate, days] : [];

    // 1. KPI Strip
    const [kpiRev] = await req.dbQuery(
      `SELECT COALESCE(ROUND(SUM(p.amount), 2), 0) AS totalRevenue
       FROM PAYMENT p
       JOIN ORDERS o ON p.order_id = o.order_id
       WHERE p.payment_status = 'SUCCESS' AND ${dateFilter}`,
      dateParams
    );

    const [kpiActive] = await req.dbQuery(
      `SELECT COUNT(*) AS activeOrders
       FROM ORDERS
       WHERE order_status NOT IN ('DELIVERED', 'CANCELLED')`
    );

    const [kpiAvgTime] = await req.dbQuery(
      `SELECT COALESCE(ROUND(AVG(t.mins), 1), 0) AS avgDeliveryMins
       FROM (
         SELECT TIMESTAMPDIFF(MINUTE, MIN(osh.updated_at), MAX(osh.updated_at)) AS mins
         FROM ORDERS o
         JOIN ORDER_STATUS_HISTORY osh ON o.order_id = osh.order_id
         WHERE o.order_status = 'DELIVERED' AND ${dateFilter}
         GROUP BY o.order_id
       ) t`,
      dateParams
    );

    const [kpiMatch] = await req.dbQuery(
      `SELECT
         COUNT(*) AS totalVerified,
         SUM(CASE WHEN dv.address_match_status = 'MATCHED' THEN 1 ELSE 0 END) AS matchedCount
       FROM DELIVERY_VERIFICATION dv
       JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
       JOIN ORDERS o ON dt.order_id = o.order_id
       WHERE ${dateFilter}`,
      dateParams
    );

    const [kpiComplaints] = await req.dbQuery(
      `SELECT COUNT(*) AS unresolvedComplaints
       FROM COMPLAINT
       WHERE complaint_status IN ('OPEN', 'IN_PROGRESS')`
    );

    const totalVerified = Number(kpiMatch?.totalVerified || 0);
    const matchedCount = Number(kpiMatch?.matchedCount || 0);
    const matchRate = totalVerified > 0 ? Number(((matchedCount / totalVerified) * 100).toFixed(1)) : 100;

    // 2. Time-series Revenue & Order Volume
    const bucketExpr =
      days && days <= 30
        ? "DATE_FORMAT(o.order_date, '%Y-%m-%d')"
        : "DATE_FORMAT(DATE_SUB(DATE(o.order_date), INTERVAL WEEKDAY(o.order_date) DAY), '%Y-%m-%d')";

    const revenueSeries = await req.dbQuery(
      `SELECT
         ${bucketExpr} AS bucket,
         COUNT(DISTINCT o.order_id) AS orders,
         COALESCE(ROUND(SUM(CASE WHEN p.payment_status = 'SUCCESS' THEN p.amount ELSE 0 END), 2), 0) AS revenue
       FROM ORDERS o
       LEFT JOIN PAYMENT p ON o.order_id = p.order_id
       WHERE ${dateFilter}
       GROUP BY bucket
       ORDER BY bucket ASC`,
      dateParams
    );

    // 3. Order Status Distribution
    const statusDist = await req.dbQuery(
      `SELECT o.order_status AS status, COUNT(*) AS count
       FROM ORDERS o
       WHERE ${dateFilter}
       GROUP BY o.order_status
       ORDER BY count DESC`,
      dateParams
    );

    // 4. Payment Method Breakdown
    const paymentBreakdown = await req.dbQuery(
      `SELECT
         p.payment_method AS method,
         COUNT(*) AS count,
         COALESCE(ROUND(SUM(CASE WHEN p.payment_status = 'SUCCESS' THEN p.amount ELSE 0 END), 2), 0) AS revenue
       FROM PAYMENT p
       JOIN ORDERS o ON p.order_id = o.order_id
       WHERE ${dateFilter}
       GROUP BY p.payment_method
       ORDER BY revenue DESC`,
      dateParams
    );

    // 5. Top Restaurants by Confirmed Revenue
    const topRestaurants = await req.dbQuery(
      `SELECT
         r.restaurant_id,
         r.restaurant_name,
         COUNT(DISTINCT o.order_id) AS orders,
         COALESCE(ROUND(SUM(p.amount), 2), 0) AS revenue
       FROM RESTAURANT r
       JOIN ORDERS o ON r.restaurant_id = o.restaurant_id
       JOIN PAYMENT p ON o.order_id = p.order_id AND p.payment_status = 'SUCCESS'
       WHERE ${dateFilter}
       GROUP BY r.restaurant_id, r.restaurant_name
       ORDER BY revenue DESC
       LIMIT 6`,
      dateParams
    );

    // 6. Incident Ticker (Active Mismatches + Unresolved Complaints)
    const mismatchIncidents = await req.dbQuery(
      `SELECT verification_id, order_id, customer_name, partner_name, intended_address, drop_location, verified_at, complaint_status
       FROM v_wrong_address_audit
       ORDER BY verified_at DESC
       LIMIT 6`
    );

    const openComplaints = await req.dbQuery(
      `SELECT cp.complaint_id, cp.order_id, cp.issue_type, cp.complaint_status, cp.description, cp.created_at,
              CONCAT(c.first_name, ' ', c.last_name) AS customer_name
       FROM COMPLAINT cp
       JOIN ORDERS o ON cp.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       WHERE cp.complaint_status IN ('OPEN', 'IN_PROGRESS')
       ORDER BY cp.created_at DESC
       LIMIT 6`
    );

    // 7. Recent Orders
    const recentOrders = await req.dbQuery(
      `SELECT order_id, order_date, order_status, total_amount, customer_name, restaurant_name,
              delivery_address, pincode, payment_method, payment_status, partner_name
       FROM v_live_order_board
       ORDER BY order_date DESC, order_id DESC
       LIMIT 12`
    );

    sendSuccess(req, res, {
      range: rangeKey,
      kpis: {
        totalRevenue: Number(kpiRev?.totalRevenue || 0),
        activeOrders: Number(kpiActive?.activeOrders || 0),
        avgDeliveryMins: Number(kpiAvgTime?.avgDeliveryMins || 0),
        matchRate,
        totalVerified,
        unresolvedComplaints: Number(kpiComplaints?.unresolvedComplaints || 0),
      },
      charts: {
        revenueSeries,
        statusDist,
        paymentBreakdown,
        topRestaurants,
      },
      incidents: {
        mismatches: mismatchIncidents,
        complaints: openComplaints,
      },
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:orderId', async (req, res, next) => {
  try {
    const orderId = Number(req.params.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw createHttpError(400, 'Invalid order ID');
    }

    const orders = await req.dbQuery(
      'SELECT * FROM v_live_order_board WHERE order_id = ?',
      [orderId]
    );
    if (!orders.length) {
      throw createHttpError(404, `Order #${orderId} not found`, 'NOT_FOUND');
    }

    const items = await req.dbQuery(
      `SELECT oi.order_item_id, oi.item_id, fi.item_name, fi.category, fi.is_veg,
              oi.quantity, oi.unit_price, oi.subtotal
       FROM ORDER_ITEMS oi
       JOIN FOOD_ITEM fi ON oi.item_id = fi.item_id
       WHERE oi.order_id = ?
       ORDER BY oi.order_item_id ASC`,
      [orderId]
    );

    const history = await req.dbQuery(
      `SELECT history_id, previous_status, current_status, updated_at
       FROM ORDER_STATUS_HISTORY
       WHERE order_id = ?
       ORDER BY updated_at ASC, history_id ASC`,
      [orderId]
    );

    const complaints = await req.dbQuery(
      `SELECT complaint_id, issue_type, description, complaint_status, created_at, resolved_at
       FROM COMPLAINT
       WHERE order_id = ?
       ORDER BY created_at DESC`,
      [orderId]
    );

    const feedbacks = await req.dbQuery(
      `SELECT feedback_id, rating, delivery_rating, comments, submitted_at
       FROM FEEDBACK
       WHERE order_id = ?`,
      [orderId]
    );

    sendSuccess(req, res, {
      order: orders[0],
      items,
      history,
      complaints,
      feedback: feedbacks[0] || null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
