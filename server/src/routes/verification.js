const express = require('express');
const { sendSuccess } = require('../db');
const { createHttpError } = require('../middleware/errorHandler');
const { getCentroid, haversineMeters } = require('../utils/geo');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;
    const search = req.query.search ? String(req.query.search).trim() : '';
    const status = req.query.status ? String(req.query.status).trim().toUpperCase() : '';

    // KPI strip
    const [kpi] = await req.dbQuery(`
      SELECT
        COUNT(*) AS totalVerified,
        SUM(CASE WHEN address_match_status = 'MATCHED' THEN 1 ELSE 0 END) AS matchedCount,
        SUM(CASE WHEN address_match_status = 'MISMATCH' THEN 1 ELSE 0 END) AS mismatchCount,
        SUM(CASE WHEN otp_code IS NULL OR otp_code = '' THEN 1 ELSE 0 END) AS missingOtpCount
      FROM DELIVERY_VERIFICATION
    `);

    const where = [];
    const params = [];

    if (status === 'MATCHED' || status === 'MISMATCH') {
      where.push('dv.address_match_status = ?');
      params.push(status);
    }
    if (search) {
      where.push(
        '(CAST(o.order_id AS CHAR) LIKE ? OR CONCAT(c.first_name, " ", c.last_name) LIKE ? OR dp.partner_name LIKE ? OR a.street LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [countRow] = await req.dbQuery(
      `SELECT COUNT(*) AS total
       FROM DELIVERY_VERIFICATION dv
       JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
       JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
       JOIN ORDERS o ON dt.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN ADDRESS a ON o.address_id = a.address_id
       ${whereSql}`,
      params
    );

    const rows = await req.dbQuery(
      `SELECT
         dv.verification_id,
         dv.tracking_id,
         dv.otp_code,
         dv.proof_photo_url,
         dv.delivered_lat,
         dv.delivered_lng,
         dv.address_match_status,
         dv.verified_at,
         dt.order_id,
         dt.current_location AS drop_location,
         dt.tracking_status,
         dp.delivery_partner_id,
         dp.partner_name,
         dp.vehicle_number,
         CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
         a.street AS intended_address,
         a.pincode,
         cp.complaint_id,
         cp.complaint_status
       FROM DELIVERY_VERIFICATION dv
       JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
       JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
       JOIN ORDERS o ON dt.order_id = o.order_id
       JOIN CUSTOMER c ON o.customer_id = c.customer_id
       JOIN ADDRESS a ON o.address_id = a.address_id
       LEFT JOIN COMPLAINT cp ON cp.complaint_id = (
         SELECT MAX(cp2.complaint_id)
         FROM COMPLAINT cp2
         WHERE cp2.order_id = o.order_id AND cp2.issue_type = 'WRONG_ADDRESS'
       )
       ${whereSql}
       ORDER BY CASE WHEN dv.address_match_status = 'MISMATCH' THEN 0 ELSE 1 END ASC,
                dv.verified_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const items = rows.map((row) => {
      const target = getCentroid(row.pincode, row.intended_address);
      const driftMeters = haversineMeters(
        target.lat,
        target.lng,
        row.delivered_lat,
        row.delivered_lng
      );
      return {
        ...row,
        intended_lat: target.lat,
        intended_lng: target.lng,
        drift_meters: driftMeters,
      };
    });

    // Forensic mismatch highlight cards (top 6 mismatches)
    const mismatchRows = await req.dbQuery(
      `SELECT * FROM v_wrong_address_audit ORDER BY verified_at DESC LIMIT 6`
    );
    const mismatches = mismatchRows.map((m) => {
      const target = getCentroid(m.pincode, m.intended_address);
      return {
        ...m,
        intended_lat: target.lat,
        intended_lng: target.lng,
        drift_meters: haversineMeters(target.lat, target.lng, m.delivered_lat, m.delivered_lng),
      };
    });

    // Unverified tracking candidates
    const unverifiedRows = await req.dbQuery(`
      SELECT
        dt.tracking_id,
        dt.order_id,
        dt.tracking_status,
        dt.current_location,
        dt.latitude,
        dt.longitude,
        dp.partner_name,
        CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
        a.street AS intended_address,
        a.pincode
      FROM DELIVERY_TRACKING dt
      JOIN ORDERS o ON dt.order_id = o.order_id
      JOIN CUSTOMER c ON o.customer_id = c.customer_id
      JOIN ADDRESS a ON o.address_id = a.address_id
      JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
      WHERE NOT EXISTS (
        SELECT 1 FROM DELIVERY_VERIFICATION dv WHERE dv.tracking_id = dt.tracking_id
      )
      AND dt.tracking_id = (
        SELECT dt2.tracking_id FROM DELIVERY_TRACKING dt2
        WHERE dt2.order_id = dt.order_id
        ORDER BY dt2.last_updated DESC, dt2.tracking_id DESC
        LIMIT 1
      )
      ORDER BY dt.last_updated DESC
      LIMIT 25
    `);

    const unverified = unverifiedRows.map((u) => {
      const target = getCentroid(u.pincode, u.intended_address);
      return {
        ...u,
        intended_lat: target.lat,
        intended_lng: target.lng,
      };
    });

    const total = Number(countRow?.total || 0);

    sendSuccess(req, res, {
      kpis: {
        totalVerified: Number(kpi?.totalVerified || 0),
        matchedCount: Number(kpi?.matchedCount || 0),
        mismatchCount: Number(kpi?.mismatchCount || 0),
        missingOtpCount: Number(kpi?.missingOtpCount || 0),
      },
      mismatches,
      unverified,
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

router.post('/verify', async (req, res, next) => {
  try {
    const {
      tracking_id,
      otp_code,
      proof_photo_url = 'https://cdn.pulsebite.local/proof/live-drop.jpg',
      delivered_lat,
      delivered_lng,
    } = req.body || {};

    if (!tracking_id || delivered_lat === undefined || delivered_lng === undefined) {
      throw createHttpError(400, 'tracking_id, delivered_lat, and delivered_lng are required');
    }

    const trackRows = await req.dbQuery(
      `SELECT dt.tracking_id, dt.order_id, a.street, a.pincode
       FROM DELIVERY_TRACKING dt
       JOIN ORDERS o ON dt.order_id = o.order_id
       JOIN ADDRESS a ON o.address_id = a.address_id
       WHERE dt.tracking_id = ?`,
      [Number(tracking_id)]
    );
    if (!trackRows.length) {
      throw createHttpError(404, `Tracking #${tracking_id} not found`, 'NOT_FOUND');
    }

    const target = getCentroid(trackRows[0].pincode, trackRows[0].street);
    const driftMeters = haversineMeters(
      target.lat,
      target.lng,
      Number(delivered_lat),
      Number(delivered_lng)
    );
    const cleanOtp = otp_code ? String(otp_code).trim() : null;
    const matchStatus = driftMeters > 100 || !cleanOtp ? 'MISMATCH' : 'MATCHED';

    const ins = await req.dbQuery(
      `INSERT INTO DELIVERY_VERIFICATION
         (tracking_id, otp_code, proof_photo_url, delivered_lat, delivered_lng, address_match_status, verified_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [
        Number(tracking_id),
        cleanOtp,
        String(proof_photo_url).trim(),
        Number(delivered_lat),
        Number(delivered_lng),
        matchStatus,
      ]
    );

    const [created] = await req.dbQuery(
      'SELECT * FROM DELIVERY_VERIFICATION WHERE verification_id = ?',
      [ins.insertId]
    );

    sendSuccess(
      req,
      res,
      {
        verification: created,
        drift_meters: driftMeters,
        intended_lat: target.lat,
        intended_lng: target.lng,
      },
      201
    );
  } catch (err) {
    next(err);
  }
});

router.post('/:verificationId/escalate', async (req, res, next) => {
  try {
    const verificationId = Number(req.params.verificationId);
    const rows = await req.dbQuery(
      `SELECT dv.verification_id, dv.delivered_lat, dv.delivered_lng, dv.otp_code,
              dt.order_id, a.street, a.pincode
       FROM DELIVERY_VERIFICATION dv
       JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
       JOIN ORDERS o ON dt.order_id = o.order_id
       JOIN ADDRESS a ON o.address_id = a.address_id
       WHERE dv.verification_id = ?`,
      [verificationId]
    );

    if (!rows.length) {
      throw createHttpError(404, `Verification #${verificationId} not found`, 'NOT_FOUND');
    }

    const row = rows[0];
    const target = getCentroid(row.pincode, row.street);
    const driftMeters = haversineMeters(
      target.lat,
      target.lng,
      row.delivered_lat,
      row.delivered_lng
    );

    const existing = await req.dbQuery(
      "SELECT complaint_id FROM COMPLAINT WHERE order_id = ? AND issue_type = 'WRONG_ADDRESS'",
      [row.order_id]
    );
    if (existing.length) {
      throw createHttpError(
        409,
        `WRONG_ADDRESS complaint #${existing[0].complaint_id} already exists for Order #${row.order_id}`,
        'ALREADY_ESCALATED'
      );
    }

    const description = `Geo-fence escalation: delivered ${driftMeters}m away from intended address (${row.street})${
      row.otp_code ? '' : ' without OTP confirmation'
    }.`;

    const ins = await req.dbQuery(
      `INSERT INTO COMPLAINT (order_id, issue_type, description, complaint_status, created_at)
       VALUES (?, 'WRONG_ADDRESS', ?, 'OPEN', NOW())`,
      [row.order_id, description]
    );

    const [created] = await req.dbQuery('SELECT * FROM COMPLAINT WHERE complaint_id = ?', [
      ins.insertId,
    ]);
    sendSuccess(req, res, created, 201);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
