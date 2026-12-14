const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');
const { getCentroid } = require('../utils/geo');

const router = express.Router();

const ORDER_FLOW = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

router.get('/orders', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;
    const search = req.query.search ? String(req.query.search).trim() : '';
    const status = req.query.status ? String(req.query.status).trim().toUpperCase() : '';

    const where = [];
    const params = [];

    if (status && status !== 'ALL') {
      if (status === 'ACTIVE') {
        where.push("order_status NOT IN ('DELIVERED', 'CANCELLED')");
      } else {
        where.push('order_status = ?');
        params.push(status);
      }
    }

    if (search) {
      where.push(
        '(CAST(order_id AS CHAR) LIKE ? OR customer_name LIKE ? OR restaurant_name LIKE ? OR delivery_address LIKE ? OR COALESCE(partner_name, "") LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total FROM v_live_order_board ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const items = await req.dbQuery(
      `SELECT * FROM v_live_order_board
       ${whereSql}
       ORDER BY
         CASE WHEN order_status NOT IN ('DELIVERED', 'CANCELLED') THEN 0 ELSE 1 END ASC,
         order_date DESC,
         order_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    sendSuccess(req, res, {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/map', async (req, res, next) => {
  try {
    const scope = String(req.query.scope || 'active').toLowerCase();

    const [countsRow] = await req.dbQuery(`
      SELECT
        (SELECT COUNT(*) FROM ORDERS WHERE order_status NOT IN ('DELIVERED', 'CANCELLED')) AS activeCount,
        (SELECT COUNT(*) FROM DELIVERY_VERIFICATION WHERE address_match_status = 'MISMATCH') AS mismatchCount,
        (SELECT COUNT(*) FROM ORDERS WHERE order_status = 'DELIVERED') AS deliveredCount,
        (SELECT COUNT(*) FROM ORDERS) AS allCount
    `);

    let whereSql = "o.order_status NOT IN ('DELIVERED', 'CANCELLED')";
    let limitSql = 'LIMIT 60';

    if (scope === 'mismatch') {
      whereSql = "dv.address_match_status = 'MISMATCH'";
      limitSql = 'LIMIT 60';
    } else if (scope === 'delivered') {
      whereSql = "o.order_status = 'DELIVERED'";
      limitSql = 'LIMIT 35';
    } else if (scope === 'all') {
      whereSql = '1=1';
      limitSql = 'LIMIT 60';
    }

    const rows = await req.dbQuery(`
      SELECT
        o.order_id,
        o.order_status,
        o.order_date,
        o.total_amount,
        CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
        r.restaurant_name,
        r.location AS restaurant_location,
        a.street AS delivery_address,
        a.pincode,
        dt.tracking_id,
        dt.tracking_status,
        dt.current_location,
        dt.latitude AS rider_lat,
        dt.longitude AS rider_lng,
        dp.partner_name,
        dp.vehicle_number,
        dv.address_match_status,
        dv.delivered_lat,
        dv.delivered_lng
      FROM ORDERS o
      JOIN CUSTOMER c ON o.customer_id = c.customer_id
      JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
      JOIN ADDRESS a ON o.address_id = a.address_id
      LEFT JOIN DELIVERY_TRACKING dt ON dt.tracking_id = (
        SELECT dt2.tracking_id
        FROM DELIVERY_TRACKING dt2
        WHERE dt2.order_id = o.order_id
        ORDER BY dt2.last_updated DESC, dt2.tracking_id DESC
        LIMIT 1
      )
      LEFT JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
      LEFT JOIN DELIVERY_VERIFICATION dv ON dt.tracking_id = dv.tracking_id
      WHERE ${whereSql}
      ORDER BY o.order_date DESC, o.order_id DESC
      ${limitSql}
    `);

    const markers = rows.map((row) => {
      const restC = getCentroid(null, row.restaurant_location);
      const custC = getCentroid(row.pincode, row.delivery_address);
      return {
        ...row,
        restaurant_lat: restC.lat,
        restaurant_lng: restC.lng,
        customer_lat: custC.lat,
        customer_lng: custC.lng,
      };
    });

    sendSuccess(req, res, {
      scope,
      counts: {
        active: Number(countsRow?.activeCount || 0),
        mismatch: Number(countsRow?.mismatchCount || 0),
        delivered: Number(countsRow?.deliveredCount || 0),
        all: Number(countsRow?.allCount || 0),
      },
      markers,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:orderId', async (req, res, next) => {
  try {
    const orderId = Number(req.params.orderId);
    const orders = await req.dbQuery('SELECT * FROM v_live_order_board WHERE order_id = ?', [orderId]);
    if (!orders.length) {
      throw createHttpError(404, `Order #${orderId} not found`, 'NOT_FOUND');
    }

    const order = orders[0];
    const restC = getCentroid(null, order.restaurant_location);
    const custC = getCentroid(order.pincode, order.delivery_address);

    const history = await req.dbQuery(
      `SELECT history_id, previous_status, current_status, updated_at
       FROM ORDER_STATUS_HISTORY
       WHERE order_id = ?
       ORDER BY updated_at ASC, history_id ASC`,
      [orderId]
    );

    const trackingPoints = await req.dbQuery(
      `SELECT dt.tracking_id, dt.delivery_partner_id, dp.partner_name, dp.vehicle_number,
              dt.current_location, dt.latitude, dt.longitude, dt.tracking_status, dt.last_updated
       FROM DELIVERY_TRACKING dt
       JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
       WHERE dt.order_id = ?
       ORDER BY dt.last_updated ASC, dt.tracking_id ASC`,
      [orderId]
    );

    const verifications = await req.dbQuery(
      `SELECT dv.*
       FROM DELIVERY_VERIFICATION dv
       JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
       WHERE dt.order_id = ?`,
      [orderId]
    );

    const partners = await req.dbQuery(
      `SELECT delivery_partner_id, partner_name, phone_number, vehicle_number, availability_status
       FROM DELIVERY_PARTNER
       WHERE availability_status <> 'OFFLINE'
       ORDER BY CASE WHEN availability_status = 'AVAILABLE' THEN 0 ELSE 1 END, partner_name ASC`
    );

    const items = await req.dbQuery(
      `SELECT oi.order_item_id, fi.item_name, oi.quantity, oi.unit_price, oi.subtotal
       FROM ORDER_ITEMS oi
       JOIN FOOD_ITEM fi ON oi.item_id = fi.item_id
       WHERE oi.order_id = ?`,
      [orderId]
    );

    sendSuccess(req, res, {
      order: {
        ...order,
        restaurant_lat: restC.lat,
        restaurant_lng: restC.lng,
        customer_lat: custC.lat,
        customer_lng: custC.lng,
      },
      items,
      history,
      trackingPoints,
      verification: verifications[0] || null,
      partners,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:orderId/advance', async (req, res, next) => {
  try {
    const orderId = Number(req.params.orderId);
    const result = await req.dbTransaction(async (tx) => {
      const rows = await tx.query(
        'SELECT order_id, order_status FROM ORDERS WHERE order_id = ? FOR UPDATE',
        [orderId]
      );
      if (!rows.length) {
        throw createHttpError(404, `Order #${orderId} not found`, 'NOT_FOUND');
      }

      const currentStatus = rows[0].order_status;
      if (currentStatus === 'DELIVERED' || currentStatus === 'CANCELLED') {
        throw createHttpError(400, `Order #${orderId} is already in terminal state ${currentStatus}`);
      }

      const idx = ORDER_FLOW.indexOf(currentStatus);
      const nextStatus = ORDER_FLOW[idx + 1];

      // Trigger trg_orders_after_update handles ORDER_STATUS_HISTORY & freeing DELIVERY_PARTNER
      await tx.query('UPDATE ORDERS SET order_status = ? WHERE order_id = ?', [nextStatus, orderId]);

      if (nextStatus === 'DELIVERED') {
        await tx.query(
          `UPDATE PAYMENT
           SET payment_status = 'SUCCESS', payment_date = NOW()
           WHERE order_id = ? AND payment_method = 'COD' AND payment_status = 'PENDING'`,
          [orderId]
        );
      }

      const [updated] = await tx.query('SELECT * FROM v_live_order_board WHERE order_id = ?', [
        orderId,
      ]);
      return { previousStatus: currentStatus, nextStatus, order: updated };
    });

    sendSuccess(req, res, result);
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:orderId/assign', async (req, res, next) => {
  try {
    const orderId = Number(req.params.orderId);
    const partnerId = Number(req.body?.delivery_partner_id);
    if (!partnerId) {
      throw createHttpError(400, 'delivery_partner_id is required');
    }

    const result = await req.dbTransaction(async (tx) => {
      const orders = await tx.query(
        `SELECT o.order_id, o.order_status, r.location AS restaurant_location
         FROM ORDERS o
         JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
         WHERE o.order_id = ?`,
        [orderId]
      );
      if (!orders.length) {
        throw createHttpError(404, `Order #${orderId} not found`, 'NOT_FOUND');
      }

      const partners = await tx.query(
        'SELECT delivery_partner_id, partner_name, availability_status FROM DELIVERY_PARTNER WHERE delivery_partner_id = ?',
        [partnerId]
      );
      if (!partners.length) {
        throw createHttpError(404, `Delivery partner #${partnerId} not found`, 'NOT_FOUND');
      }
      if (partners[0].availability_status === 'OFFLINE') {
        throw createHttpError(400, 'Cannot assign an OFFLINE delivery partner');
      }

      const restC = getCentroid(null, orders[0].restaurant_location);

      await tx.query(
        "UPDATE DELIVERY_PARTNER SET availability_status = 'BUSY' WHERE delivery_partner_id = ?",
        [partnerId]
      );

      const ins = await tx.query(
        `INSERT INTO DELIVERY_TRACKING
           (order_id, delivery_partner_id, current_location, latitude, longitude, tracking_status, last_updated)
         VALUES (?, ?, ?, ?, ?, 'ASSIGNED', NOW())`,
        [
          orderId,
          partnerId,
          `${orders[0].restaurant_location} (Dispatched)`,
          restC.lat,
          restC.lng,
        ]
      );

      return { tracking_id: ins.insertId, partner: partners[0] };
    });

    sendSuccess(req, res, result, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:orderId/ping', async (req, res, next) => {
  try {
    const orderId = Number(req.params.orderId);
    const {
      delivery_partner_id,
      current_location,
      latitude,
      longitude,
      tracking_status = 'IN_TRANSIT',
    } = req.body || {};

    if (!current_location || latitude === undefined || longitude === undefined) {
      throw createHttpError(400, 'current_location, latitude, and longitude are required');
    }

    let partnerId = delivery_partner_id ? Number(delivery_partner_id) : null;
    if (!partnerId) {
      const latest = await req.dbQuery(
        `SELECT delivery_partner_id FROM DELIVERY_TRACKING
         WHERE order_id = ? ORDER BY last_updated DESC, tracking_id DESC LIMIT 1`,
        [orderId]
      );
      if (!latest.length) {
        throw createHttpError(400, 'Assign a delivery partner before sending GPS pings');
      }
      partnerId = latest[0].delivery_partner_id;
    }

    const ins = await req.dbQuery(
      `INSERT INTO DELIVERY_TRACKING
         (order_id, delivery_partner_id, current_location, latitude, longitude, tracking_status, last_updated)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [
        orderId,
        partnerId,
        String(current_location).trim(),
        Number(latitude),
        Number(longitude),
        tracking_status,
      ]
    );

    const [created] = await req.dbQuery('SELECT * FROM DELIVERY_TRACKING WHERE tracking_id = ?', [
      ins.insertId,
    ]);
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
