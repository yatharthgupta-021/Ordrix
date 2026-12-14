const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/lookups', async (req, res, next) => {
  try {
    const customers = await req.dbQuery(
      "SELECT customer_id, CONCAT(first_name, ' ', last_name) AS name, email FROM CUSTOMER ORDER BY customer_id ASC"
    );
    const restaurants = await req.dbQuery(
      'SELECT restaurant_id, restaurant_name, location FROM RESTAURANT ORDER BY restaurant_id ASC'
    );
    sendSuccess(req, res, { customers, restaurants });
  } catch (err) {
    next(err);
  }
});

// Helper to parse pagination
function getPagination(req) {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const offset = (page - 1) * limit;
  const search = req.query.search ? String(req.query.search).trim() : '';
  return { page, limit, offset, search };
}

// 1. CUSTOMERS (+ CUSTOMER_PHONE)
router.get('/customers', async (req, res, next) => {
  try {
    const { page, limit, offset, search } = getPagination(req);
    const where = search
      ? 'WHERE c.first_name LIKE ? OR c.last_name LIKE ? OR c.email LIKE ?'
      : '';
    const params = search ? [`%${search}%`, `%${search}%`, `%${search}%`] : [];

    const [countRow] = await req.dbQuery(`SELECT COUNT(*) AS total FROM CUSTOMER c ${where}`, params);
    const rows = await req.dbQuery(
      `SELECT
         c.customer_id, c.first_name, c.last_name, c.dob, c.age, c.email, c.registration_date,
         GROUP_CONCAT(cp.phone_number ORDER BY cp.phone_number SEPARATOR ',') AS phones
       FROM CUSTOMER c
       LEFT JOIN CUSTOMER_PHONE cp ON c.customer_id = cp.customer_id
       ${where}
       GROUP BY c.customer_id, c.first_name, c.last_name, c.dob, c.age, c.email, c.registration_date
       ORDER BY c.customer_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const items = rows.map((r) => ({
      ...r,
      phones: r.phones ? r.phones.split(',') : [],
    }));
    const total = Number(countRow?.total || 0);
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

router.post('/customers', async (req, res, next) => {
  try {
    const { first_name, last_name, dob, email, password = 'ChangeMe123!', phones = [] } = req.body || {};
    if (!first_name || !last_name || !dob || !email) {
      throw createHttpError(400, 'first_name, last_name, dob, and email are required');
    }

    const created = await req.dbTransaction(async (tx) => {
      const ins = await tx.query(
        `INSERT INTO CUSTOMER (first_name, last_name, dob, age, email, password_hash, registration_date)
         VALUES (?, ?, ?, TIMESTAMPDIFF(YEAR, ?, CURDATE()), ?, ?, NOW())`,
        [
          String(first_name).trim(),
          String(last_name).trim(),
          dob,
          dob,
          String(email).trim(),
          `$2b$10$hash_${Date.now()}_${String(password).slice(0, 8)}`,
        ]
      );
      const cid = ins.insertId;
      const cleanPhones = Array.isArray(phones)
        ? [...new Set(phones.map((p) => String(p).trim()).filter(Boolean))]
        : [];
      for (const phone of cleanPhones) {
        await tx.query('INSERT INTO CUSTOMER_PHONE (customer_id, phone_number) VALUES (?, ?)', [
          cid,
          phone,
        ]);
      }
      const [row] = await tx.query('SELECT * FROM CUSTOMER WHERE customer_id = ?', [cid]);
      return { ...row, phones: cleanPhones };
    });

    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { first_name, last_name, dob, email } = req.body || {};
    if (!first_name || !last_name || !dob || !email) {
      throw createHttpError(400, 'first_name, last_name, dob, and email are required');
    }
    await req.dbQuery(
      `UPDATE CUSTOMER
       SET first_name = ?, last_name = ?, dob = ?, age = TIMESTAMPDIFF(YEAR, ?, CURDATE()), email = ?
       WHERE customer_id = ?`,
      [String(first_name).trim(), String(last_name).trim(), dob, dob, String(email).trim(), id]
    );
    const [updated] = await req.dbQuery('SELECT * FROM CUSTOMER WHERE customer_id = ?', [id]);
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await req.dbQuery('DELETE FROM CUSTOMER WHERE customer_id = ?', [id]);
    if (result.affectedRows === 0) {
      throw createHttpError(404, `Customer #${id} not found`, 'NOT_FOUND');
    }
    sendSuccess(req, res, { deletedId: id });
  } catch (err) {
    next(err);
  }
});

router.post('/customers/:id/phones', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const phone = String(req.body?.phone_number || '').trim();
    if (!phone) throw createHttpError(400, 'phone_number is required');
    await req.dbQuery('INSERT INTO CUSTOMER_PHONE (customer_id, phone_number) VALUES (?, ?)', [
      id,
      phone,
    ]);
    sendSuccess(req, res, { customer_id: id, phone_number: phone }, 201);
  } catch (err) {
    next(err);
  }
});

router.delete('/customers/:id/phones/:phone', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const phone = decodeURIComponent(req.params.phone);
    await req.dbQuery('DELETE FROM CUSTOMER_PHONE WHERE customer_id = ? AND phone_number = ?', [
      id,
      phone,
    ]);
    sendSuccess(req, res, { customer_id: id, phone_number: phone });
  } catch (err) {
    next(err);
  }
});

// 2. ADDRESSES
router.get('/addresses', async (req, res, next) => {
  try {
    const { page, limit, offset, search } = getPagination(req);
    const where = search
      ? "WHERE a.street LIKE ? OR a.city LIKE ? OR a.pincode LIKE ? OR CONCAT(c.first_name, ' ', c.last_name) LIKE ?"
      : '';
    const like = `%${search}%`;
    const params = search ? [like, like, like, like] : [];

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total
       FROM ADDRESS a JOIN CUSTOMER c ON a.customer_id = c.customer_id ${where}`,
      params
    );
    const items = await req.dbQuery(
      `SELECT a.*, CONCAT(c.first_name, ' ', c.last_name) AS customer_name
       FROM ADDRESS a
       JOIN CUSTOMER c ON a.customer_id = c.customer_id
       ${where}
       ORDER BY a.address_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const total = Number(countRow?.total || 0);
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

router.post('/addresses', async (req, res, next) => {
  try {
    const { customer_id, street, city, pincode, address_type = 'HOME' } = req.body || {};
    const ins = await req.dbQuery(
      'INSERT INTO ADDRESS (customer_id, street, city, pincode, address_type) VALUES (?, ?, ?, ?, ?)',
      [Number(customer_id), String(street || '').trim(), String(city || '').trim(), String(pincode || '').trim(), address_type]
    );
    const [created] = await req.dbQuery('SELECT * FROM ADDRESS WHERE address_id = ?', [ins.insertId]);
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/addresses/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { customer_id, street, city, pincode, address_type } = req.body || {};
    await req.dbQuery(
      'UPDATE ADDRESS SET customer_id = ?, street = ?, city = ?, pincode = ?, address_type = ? WHERE address_id = ?',
      [Number(customer_id), String(street).trim(), String(city).trim(), String(pincode).trim(), address_type, id]
    );
    const [updated] = await req.dbQuery('SELECT * FROM ADDRESS WHERE address_id = ?', [id]);
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await req.dbQuery('DELETE FROM ADDRESS WHERE address_id = ?', [id]);
    if (result.affectedRows === 0) throw createHttpError(404, `Address #${id} not found`, 'NOT_FOUND');
    sendSuccess(req, res, { deletedId: id });
  } catch (err) {
    next(err);
  }
});

// 3. RESTAURANTS (+ RESTAURANT_CUISINE)
router.get('/restaurants', async (req, res, next) => {
  try {
    const { page, limit, offset, search } = getPagination(req);
    const where = search ? 'WHERE r.restaurant_name LIKE ? OR r.location LIKE ?' : '';
    const params = search ? [`%${search}%`, `%${search}%`] : [];

    const [countRow] = await req.dbQuery(`SELECT COUNT(*) AS total FROM RESTAURANT r ${where}`, params);
    const rows = await req.dbQuery(
      `SELECT r.restaurant_id, r.restaurant_name, r.location, r.contact_number,
              r.opening_time, r.closing_time, r.rating, r.is_active,
              GROUP_CONCAT(rc.cuisine_type ORDER BY rc.cuisine_type SEPARATOR ',') AS cuisines
       FROM RESTAURANT r
       LEFT JOIN RESTAURANT_CUISINE rc ON r.restaurant_id = rc.restaurant_id
       ${where}
       GROUP BY r.restaurant_id, r.restaurant_name, r.location, r.contact_number,
                r.opening_time, r.closing_time, r.rating, r.is_active
       ORDER BY r.restaurant_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const items = rows.map((r) => ({
      ...r,
      cuisines: r.cuisines ? r.cuisines.split(',') : [],
    }));
    const total = Number(countRow?.total || 0);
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

router.post('/restaurants', async (req, res, next) => {
  try {
    const {
      restaurant_name,
      location,
      contact_number,
      opening_time = '09:00:00',
      closing_time = '22:30:00',
      rating = null,
      is_active = true,
      cuisines = [],
    } = req.body || {};

    const created = await req.dbTransaction(async (tx) => {
      const ins = await tx.query(
        `INSERT INTO RESTAURANT (restaurant_name, location, contact_number, opening_time, closing_time, rating, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          String(restaurant_name).trim(),
          String(location).trim(),
          String(contact_number).trim(),
          opening_time,
          closing_time,
          rating === '' || rating === null ? null : Number(rating),
          Boolean(is_active),
        ]
      );
      const rid = ins.insertId;
      const cleanCuisines = Array.isArray(cuisines)
        ? [...new Set(cuisines.map((c) => String(c).trim()).filter(Boolean))]
        : [];
      for (const c of cleanCuisines) {
        await tx.query('INSERT INTO RESTAURANT_CUISINE (restaurant_id, cuisine_type) VALUES (?, ?)', [
          rid,
          c,
        ]);
      }
      const [row] = await tx.query('SELECT * FROM RESTAURANT WHERE restaurant_id = ?', [rid]);
      return { ...row, cuisines: cleanCuisines };
    });

    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/restaurants/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { restaurant_name, location, contact_number, opening_time, closing_time, rating, is_active } =
      req.body || {};
    await req.dbQuery(
      `UPDATE RESTAURANT
       SET restaurant_name = ?, location = ?, contact_number = ?, opening_time = ?, closing_time = ?, rating = ?, is_active = ?
       WHERE restaurant_id = ?`,
      [
        String(restaurant_name).trim(),
        String(location).trim(),
        String(contact_number).trim(),
        opening_time,
        closing_time,
        rating === '' || rating === null ? null : Number(rating),
        Boolean(is_active),
        id,
      ]
    );
    const [updated] = await req.dbQuery('SELECT * FROM RESTAURANT WHERE restaurant_id = ?', [id]);
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/restaurants/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await req.dbQuery('DELETE FROM RESTAURANT WHERE restaurant_id = ?', [id]);
    if (result.affectedRows === 0) throw createHttpError(404, `Restaurant #${id} not found`, 'NOT_FOUND');
    sendSuccess(req, res, { deletedId: id });
  } catch (err) {
    next(err);
  }
});

router.post('/restaurants/:id/cuisines', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cuisine = String(req.body?.cuisine_type || '').trim();
    if (!cuisine) throw createHttpError(400, 'cuisine_type is required');
    await req.dbQuery('INSERT INTO RESTAURANT_CUISINE (restaurant_id, cuisine_type) VALUES (?, ?)', [
      id,
      cuisine,
    ]);
    sendSuccess(req, res, { restaurant_id: id, cuisine_type: cuisine }, 201);
  } catch (err) {
    next(err);
  }
});

router.delete('/restaurants/:id/cuisines/:cuisine', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const cuisine = decodeURIComponent(req.params.cuisine);
    await req.dbQuery('DELETE FROM RESTAURANT_CUISINE WHERE restaurant_id = ? AND cuisine_type = ?', [
      id,
      cuisine,
    ]);
    sendSuccess(req, res, { restaurant_id: id, cuisine_type: cuisine });
  } catch (err) {
    next(err);
  }
});

// 4. FOOD ITEMS
router.get('/food-items', async (req, res, next) => {
  try {
    const { page, limit, offset, search } = getPagination(req);
    const where = search
      ? 'WHERE fi.item_name LIKE ? OR fi.category LIKE ? OR r.restaurant_name LIKE ?'
      : '';
    const like = `%${search}%`;
    const params = search ? [like, like, like] : [];

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total FROM FOOD_ITEM fi JOIN RESTAURANT r ON fi.restaurant_id = r.restaurant_id ${where}`,
      params
    );
    const items = await req.dbQuery(
      `SELECT fi.*, r.restaurant_name
       FROM FOOD_ITEM fi
       JOIN RESTAURANT r ON fi.restaurant_id = r.restaurant_id
       ${where}
       ORDER BY fi.item_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const total = Number(countRow?.total || 0);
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

router.post('/food-items', async (req, res, next) => {
  try {
    const {
      restaurant_id,
      item_name,
      description = '',
      price,
      category = 'MAIN_COURSE',
      is_veg = true,
      availability_status = 'AVAILABLE',
    } = req.body || {};

    const ins = await req.dbQuery(
      `INSERT INTO FOOD_ITEM (restaurant_id, item_name, description, price, category, is_veg, availability_status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(restaurant_id),
        String(item_name).trim(),
        String(description || '').trim(),
        Number(price),
        String(category).trim(),
        Boolean(is_veg),
        availability_status,
      ]
    );
    const [created] = await req.dbQuery('SELECT * FROM FOOD_ITEM WHERE item_id = ?', [ins.insertId]);
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/food-items/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { restaurant_id, item_name, description, price, category, is_veg, availability_status } =
      req.body || {};
    await req.dbQuery(
      `UPDATE FOOD_ITEM
       SET restaurant_id = ?, item_name = ?, description = ?, price = ?, category = ?, is_veg = ?, availability_status = ?
       WHERE item_id = ?`,
      [
        Number(restaurant_id),
        String(item_name).trim(),
        String(description || '').trim(),
        Number(price),
        String(category).trim(),
        Boolean(is_veg),
        availability_status,
        id,
      ]
    );
    const [updated] = await req.dbQuery('SELECT * FROM FOOD_ITEM WHERE item_id = ?', [id]);
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/food-items/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await req.dbQuery('DELETE FROM FOOD_ITEM WHERE item_id = ?', [id]);
    if (result.affectedRows === 0) throw createHttpError(404, `Food item #${id} not found`, 'NOT_FOUND');
    sendSuccess(req, res, { deletedId: id });
  } catch (err) {
    next(err);
  }
});

// 5. DELIVERY PARTNERS
router.get('/partners', async (req, res, next) => {
  try {
    const { page, limit, offset, search } = getPagination(req);
    const where = search
      ? 'WHERE partner_name LIKE ? OR phone_number LIKE ? OR vehicle_number LIKE ?'
      : '';
    const like = `%${search}%`;
    const params = search ? [like, like, like] : [];

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total FROM DELIVERY_PARTNER ${where}`,
      params
    );
    const items = await req.dbQuery(
      `SELECT * FROM DELIVERY_PARTNER ${where} ORDER BY delivery_partner_id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const total = Number(countRow?.total || 0);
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

router.post('/partners', async (req, res, next) => {
  try {
    const {
      partner_name,
      phone_number,
      vehicle_number,
      availability_status = 'AVAILABLE',
    } = req.body || {};
    const ins = await req.dbQuery(
      `INSERT INTO DELIVERY_PARTNER (partner_name, phone_number, vehicle_number, availability_status)
       VALUES (?, ?, ?, ?)`,
      [
        String(partner_name).trim(),
        String(phone_number).trim(),
        String(vehicle_number).trim().toUpperCase(),
        availability_status,
      ]
    );
    const [created] = await req.dbQuery(
      'SELECT * FROM DELIVERY_PARTNER WHERE delivery_partner_id = ?',
      [ins.insertId]
    );
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/partners/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { partner_name, phone_number, vehicle_number, availability_status } = req.body || {};
    await req.dbQuery(
      `UPDATE DELIVERY_PARTNER
       SET partner_name = ?, phone_number = ?, vehicle_number = ?, availability_status = ?
       WHERE delivery_partner_id = ?`,
      [
        String(partner_name).trim(),
        String(phone_number).trim(),
        String(vehicle_number).trim().toUpperCase(),
        availability_status,
        id,
      ]
    );
    const [updated] = await req.dbQuery(
      'SELECT * FROM DELIVERY_PARTNER WHERE delivery_partner_id = ?',
      [id]
    );
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/partners/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await req.dbQuery('DELETE FROM DELIVERY_PARTNER WHERE delivery_partner_id = ?', [
      id,
    ]);
    if (result.affectedRows === 0)
      throw createHttpError(404, `Delivery partner #${id} not found`, 'NOT_FOUND');
    sendSuccess(req, res, { deletedId: id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
