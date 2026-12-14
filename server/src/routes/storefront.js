const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/catalog', async (req, res, next) => {
  try {
    const activeOnly = req.query.activeOnly === 'true';
    const vegOnly = req.query.vegOnly === 'true';
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const cuisine = req.query.cuisine ? String(req.query.cuisine).trim() : '';
    const search = req.query.search ? String(req.query.search).trim() : '';

    const restWhere = [];
    const restParams = [];

    if (activeOnly) {
      restWhere.push('r.is_active = TRUE');
    }
    if (cuisine) {
      restWhere.push(
        'EXISTS (SELECT 1 FROM RESTAURANT_CUISINE rc2 WHERE rc2.restaurant_id = r.restaurant_id AND rc2.cuisine_type = ?)'
      );
      restParams.push(cuisine);
    }
    if (search) {
      restWhere.push(
        `(r.restaurant_name LIKE ? OR r.location LIKE ? OR EXISTS (
          SELECT 1 FROM FOOD_ITEM fi2
          WHERE fi2.restaurant_id = r.restaurant_id AND fi2.item_name LIKE ?
        ))`
      );
      const like = `%${search}%`;
      restParams.push(like, like, like);
    }

    const restSql = `
      SELECT
        r.restaurant_id,
        r.restaurant_name,
        r.location,
        r.contact_number,
        r.opening_time,
        r.closing_time,
        r.rating,
        r.is_active,
        GROUP_CONCAT(DISTINCT rc.cuisine_type ORDER BY rc.cuisine_type SEPARATOR ',') AS cuisines
      FROM RESTAURANT r
      LEFT JOIN RESTAURANT_CUISINE rc ON r.restaurant_id = rc.restaurant_id
      ${restWhere.length ? 'WHERE ' + restWhere.join(' AND ') : ''}
      GROUP BY r.restaurant_id, r.restaurant_name, r.location, r.contact_number,
               r.opening_time, r.closing_time, r.rating, r.is_active
      ORDER BY r.is_active DESC, r.rating DESC, r.restaurant_name ASC
    `;

    const restaurants = await req.dbQuery(restSql, restParams);

    const itemWhere = [];
    const itemParams = [];
    if (vegOnly) {
      itemWhere.push('fi.is_veg = TRUE');
    }
    if (maxPrice && !Number.isNaN(maxPrice)) {
      itemWhere.push('fi.price <= ?');
      itemParams.push(maxPrice);
    }
    if (search) {
      itemWhere.push('(fi.item_name LIKE ? OR fi.category LIKE ? OR r.restaurant_name LIKE ?)');
      const like = `%${search}%`;
      itemParams.push(like, like, like);
    }

    const itemsSql = `
      SELECT fi.item_id, fi.restaurant_id, fi.item_name, fi.description, fi.price,
             fi.category, fi.is_veg, fi.availability_status
      FROM FOOD_ITEM fi
      JOIN RESTAURANT r ON fi.restaurant_id = r.restaurant_id
      ${itemWhere.length ? 'WHERE ' + itemWhere.join(' AND ') : ''}
      ORDER BY fi.restaurant_id ASC, fi.availability_status ASC, fi.price ASC
    `;

    const items = await req.dbQuery(itemsSql, itemParams);

    const cuisineRows = await req.dbQuery(
      'SELECT DISTINCT cuisine_type FROM RESTAURANT_CUISINE ORDER BY cuisine_type ASC'
    );

    const itemsByRest = new Map();
    for (const item of items) {
      if (!itemsByRest.has(item.restaurant_id)) itemsByRest.set(item.restaurant_id, []);
      itemsByRest.get(item.restaurant_id).push(item);
    }

    const enriched = restaurants.map((r) => ({
      ...r,
      cuisines: r.cuisines ? r.cuisines.split(',') : [],
      items: itemsByRest.get(r.restaurant_id) || [],
    }));

    sendSuccess(req, res, {
      restaurants: enriched,
      cuisines: cuisineRows.map((c) => c.cuisine_type),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customers', async (req, res, next) => {
  try {
    const customers = await req.dbQuery(
      `SELECT customer_id, first_name, last_name, email
       FROM CUSTOMER
       ORDER BY customer_id ASC`
    );
    const addresses = await req.dbQuery(
      `SELECT address_id, customer_id, street, city, pincode, address_type
       FROM ADDRESS
       ORDER BY address_id ASC`
    );

    const addrMap = new Map();
    for (const a of addresses) {
      if (!addrMap.has(a.customer_id)) addrMap.set(a.customer_id, []);
      addrMap.get(a.customer_id).push(a);
    }

    sendSuccess(
      req,
      res,
      customers.map((c) => ({
        ...c,
        addresses: addrMap.get(c.customer_id) || [],
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/addresses', async (req, res, next) => {
  try {
    const { customer_id, street, city, pincode, address_type } = req.body || {};
    if (!customer_id || !street || !city || !pincode) {
      throw createHttpError(400, 'customer_id, street, city, and pincode are required');
    }

    const result = await req.dbQuery(
      `INSERT INTO ADDRESS (customer_id, street, city, pincode, address_type)
       VALUES (?, ?, ?, ?, ?)`,
      [Number(customer_id), String(street).trim(), String(city).trim(), String(pincode).trim(), address_type || 'HOME']
    );

    const [created] = await req.dbQuery('SELECT * FROM ADDRESS WHERE address_id = ?', [
      result.insertId,
    ]);
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/orders', async (req, res, next) => {
  try {
    const {
      customer_id,
      restaurant_id,
      address_id,
      payment_method = 'UPI',
      delivery_fee = 30.0,
      simulate_failed_payment = false,
      items = [],
    } = req.body || {};

    if (!customer_id || !restaurant_id || !address_id || !Array.isArray(items) || items.length === 0) {
      throw createHttpError(400, 'Customer, restaurant, address, and at least one cart item are required');
    }

    const result = await req.dbTransaction(async (tx) => {
      // Verify address ownership
      const addrRows = await tx.query(
        'SELECT address_id, customer_id FROM ADDRESS WHERE address_id = ?',
        [Number(address_id)]
      );
      if (!addrRows.length || Number(addrRows[0].customer_id) !== Number(customer_id)) {
        throw createHttpError(400, 'Selected address does not belong to the chosen customer');
      }

      // Verify restaurant active
      const restRows = await tx.query(
        'SELECT restaurant_id, is_active FROM RESTAURANT WHERE restaurant_id = ?',
        [Number(restaurant_id)]
      );
      if (!restRows.length || !restRows[0].is_active) {
        throw createHttpError(400, 'Selected restaurant is inactive or does not exist');
      }

      // Verify items and compute exact server-side pricing
      const itemIds = items.map((i) => Number(i.item_id));
      const placeholders = itemIds.map(() => '?').join(',');
      const dbItems = await tx.query(
        `SELECT item_id, restaurant_id, item_name, price, availability_status
         FROM FOOD_ITEM
         WHERE item_id IN (${placeholders})`,
        itemIds
      );
      const dbItemMap = new Map(dbItems.map((d) => [d.item_id, d]));

      let itemsSubtotal = 0;
      const orderLines = [];

      for (const cartLine of items) {
        const itemId = Number(cartLine.item_id);
        const qty = Number(cartLine.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          throw createHttpError(400, 'Item quantity must be a positive integer');
        }
        const dbItem = dbItemMap.get(itemId);
        if (!dbItem || Number(dbItem.restaurant_id) !== Number(restaurant_id)) {
          throw createHttpError(400, `Food item #${itemId} does not belong to restaurant #${restaurant_id}`);
        }
        if (dbItem.availability_status !== 'AVAILABLE') {
          throw createHttpError(400, `Item "${dbItem.item_name}" is currently ${dbItem.availability_status}`);
        }
        const unitPrice = Number(dbItem.price);
        const subtotal = Number((unitPrice * qty).toFixed(2));
        itemsSubtotal += subtotal;
        orderLines.push({ itemId, qty, unitPrice, subtotal });
      }

      const fee = Number(Number(delivery_fee).toFixed(2));
      const totalAmount = Number((itemsSubtotal + fee).toFixed(2));
      const initialOrderStatus = simulate_failed_payment ? 'CANCELLED' : 'PLACED';

      // Insert ORDERS (trg_orders_after_insert automatically logs initial ORDER_STATUS_HISTORY)
      const orderRes = await tx.query(
        `INSERT INTO ORDERS (customer_id, restaurant_id, address_id, order_date, delivery_fee, total_amount, order_status, estimated_delivery_time)
         VALUES (?, ?, ?, NOW(), ?, ?, ?, DATE_ADD(NOW(), INTERVAL 40 MINUTE))`,
        [Number(customer_id), Number(restaurant_id), Number(address_id), fee, totalAmount, initialOrderStatus]
      );
      const orderId = orderRes.insertId;

      for (const line of orderLines) {
        await tx.query(
          `INSERT INTO ORDER_ITEMS (order_id, item_id, quantity, unit_price, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [orderId, line.itemId, line.qty, line.unitPrice, line.subtotal]
        );
      }

      const payStatus = simulate_failed_payment
        ? 'FAILED'
        : payment_method === 'COD'
        ? 'PENDING'
        : 'SUCCESS';

      const txnId = `TXN-${Date.now()}-${orderId}`;
      await tx.query(
        `INSERT INTO PAYMENT (order_id, payment_method, payment_status, transaction_id, payment_date, amount)
         VALUES (?, ?, ?, ?, NOW(), ?)`,
        [orderId, payment_method, payStatus, txnId, totalAmount]
      );

      const [createdOrder] = await tx.query(
        'SELECT * FROM v_live_order_board WHERE order_id = ?',
        [orderId]
      );

      return {
        order: createdOrder,
        payment: { payment_method, payment_status: payStatus, transaction_id: txnId, amount: totalAmount },
      };
    });

    sendSuccess(req, res, result, 201);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
