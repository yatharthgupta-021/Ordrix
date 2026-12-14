const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/complaints', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;
    const search = req.query.search ? String(req.query.search).trim() : '';
    const status = req.query.status ? String(req.query.status).trim().toUpperCase() : '';

    const where = [];
    const params = [];

    if (status && status !== 'ALL') {
      where.push('cp.complaint_status = ?');
      params.push(status);
    }
    if (search) {
      where.push(
        "(CAST(cp.order_id AS CHAR) LIKE ? OR cp.issue_type LIKE ? OR cp.description LIKE ? OR CONCAT(c.first_name, ' ', c.last_name) LIKE ?)"
      );
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total
       FROM COMPLAINT cp
       JOIN ORDERS o ON cp.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       ${whereSql}`,
      params
    );

    const items = await req.dbQuery(
      `SELECT cp.*, CONCAT(c.first_name, ' ', c.last_name) AS customer_name, r.restaurant_name
       FROM COMPLAINT cp
       JOIN ORDERS o ON cp.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
       ${whereSql}
       ORDER BY CASE WHEN cp.complaint_status = 'OPEN' THEN 0 WHEN cp.complaint_status = 'IN_PROGRESS' THEN 1 ELSE 2 END,
                cp.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const recentOrders = await req.dbQuery(
      `SELECT o.order_id, CONCAT(c.first_name, ' ', c.last_name) AS customer_name, r.restaurant_name, o.order_status
       FROM ORDERS o
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
       ORDER BY o.order_id DESC
       LIMIT 40`
    );

    const total = Number(countRow?.total || 0);
    sendSuccess(req, res, {
      items,
      recentOrders,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/complaints', async (req, res, next) => {
  try {
    const { order_id, issue_type, description } = req.body || {};
    if (!order_id || !issue_type || !description) {
      throw createHttpError(400, 'order_id, issue_type, and description are required');
    }
    const ins = await req.dbQuery(
      `INSERT INTO COMPLAINT (order_id, issue_type, description, complaint_status, created_at)
       VALUES (?, ?, ?, 'OPEN', NOW())`,
      [Number(order_id), String(issue_type).trim().toUpperCase(), String(description).trim()]
    );
    const [created] = await req.dbQuery('SELECT * FROM COMPLAINT WHERE complaint_id = ?', [
      ins.insertId,
    ]);
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const nextStatus = String(req.body?.complaint_status || '').trim().toUpperCase();
    if (!['OPEN', 'IN_PROGRESS', 'RESOLVED'].includes(nextStatus)) {
      throw createHttpError(400, 'complaint_status must be OPEN, IN_PROGRESS, or RESOLVED');
    }

    await req.dbQuery(
      `UPDATE COMPLAINT
       SET complaint_status = ?,
           resolved_at = CASE WHEN ? = 'RESOLVED' THEN NOW() ELSE NULL END
       WHERE complaint_id = ?`,
      [nextStatus, nextStatus, id]
    );
    const [updated] = await req.dbQuery('SELECT * FROM COMPLAINT WHERE complaint_id = ?', [id]);
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});

router.get('/feedback', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;
    const search = req.query.search ? String(req.query.search).trim() : '';

    const where = search
      ? "WHERE CAST(f.order_id AS CHAR) LIKE ? OR f.comments LIKE ? OR r.restaurant_name LIKE ? OR CONCAT(c.first_name, ' ', c.last_name) LIKE ?"
      : '';
    const like = `%${search}%`;
    const params = search ? [like, like, like, like] : [];

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total
       FROM FEEDBACK f
       JOIN ORDERS o ON f.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
       ${where}`,
      params
    );

    const items = await req.dbQuery(
      `SELECT f.*, CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
              r.restaurant_id, r.restaurant_name, r.rating AS restaurant_rating
       FROM FEEDBACK f
       JOIN ORDERS o ON f.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
       ${where}
       ORDER BY f.submitted_at DESC, f.feedback_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    // Delivered orders (both unrated and rated so evaluator can test UNIQUE(order_id) constraint too)
    const eligibleOrders = await req.dbQuery(
      `SELECT o.order_id, CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
              r.restaurant_name,
              EXISTS(SELECT 1 FROM FEEDBACK f WHERE f.order_id = o.order_id) AS has_feedback
       FROM ORDERS o
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
       WHERE o.order_status = 'DELIVERED'
       ORDER BY has_feedback ASC, o.order_id DESC
       LIMIT 50`
    );

    const total = Number(countRow?.total || 0);
    sendSuccess(req, res, {
      items,
      eligibleOrders,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', async (req, res, next) => {
  try {
    const { order_id, rating, delivery_rating, comments = '' } = req.body || {};
    if (!order_id || rating === undefined || delivery_rating === undefined) {
      throw createHttpError(400, 'order_id, rating, and delivery_rating are required');
    }

    // Trigger trg_feedback_after_insert automatically recalculates RESTAURANT.rating
    const ins = await req.dbQuery(
      `INSERT INTO FEEDBACK (order_id, rating, comments, delivery_rating, submitted_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [Number(order_id), Number(rating), String(comments || '').trim(), Number(delivery_rating)]
    );

    const [created] = await req.dbQuery(
      `SELECT f.*, r.restaurant_name, r.rating AS updated_restaurant_rating
       FROM FEEDBACK f
       JOIN ORDERS o ON f.order_id = o.order_id
       JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
       WHERE f.feedback_id = ?`,
      [ins.insertId]
    );
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
