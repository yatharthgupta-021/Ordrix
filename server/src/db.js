const path = require('path');
const fs = require('fs');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

const envPath = path.resolve(__dirname, '../.env');
const envExamplePath = path.resolve(__dirname, '../.env.example');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else if (fs.existsSync(envExamplePath)) {
  dotenv.config({ path: envExamplePath });
}

function getDbConfig(includeDatabase = true) {
  const cfg = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    decimalNumbers: true,
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false,
  };
  if (includeDatabase) {
    cfg.database = process.env.DB_NAME || 'FOOD_DELIVERY_DB';
  }
  return cfg;
}

const pool = mysql.createPool(getDbConfig(true));

function formatSqlLog(sql, params, durationMs, rowCount, status = 'OK', extra = {}) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sql: String(sql).replace(/\s+/g, ' ').trim(),
    params: params || [],
    durationMs: Number(durationMs.toFixed(2)),
    rowCount: rowCount ?? 0,
    status,
    timestamp: new Date().toISOString(),
    ...extra,
  };
}

/**
 * Express middleware attaching req.dbQuery, req.dbTransaction, and req.sqlLogs.
 */
function attachSqlSpy(req, res, next) {
  req.sqlLogs = [];

  req.dbQuery = async (sql, params = []) => {
    const start = performance.now();
    try {
      const [rows] = await pool.query(sql, params);
      const elapsed = performance.now() - start;
      const count = Array.isArray(rows) ? rows.length : rows?.affectedRows ?? 0;
      req.sqlLogs.push(formatSqlLog(sql, params, elapsed, count, 'OK'));
      return rows;
    } catch (err) {
      const elapsed = performance.now() - start;
      req.sqlLogs.push(
        formatSqlLog(sql, params, elapsed, 0, 'ERROR', {
          errno: err.errno || null,
          sqlState: err.sqlState || null,
          errorMessage: err.sqlMessage || err.message,
        })
      );
      err.sqlLogs = req.sqlLogs;
      throw err;
    }
  };

  req.dbTransaction = async (work) => {
    const conn = await pool.getConnection();
    const tx = {
      query: async (sql, params = []) => {
        const start = performance.now();
        try {
          const [rows] = await conn.query(sql, params);
          const elapsed = performance.now() - start;
          const count = Array.isArray(rows) ? rows.length : rows?.affectedRows ?? 0;
          req.sqlLogs.push(formatSqlLog(sql, params, elapsed, count, 'OK'));
          return rows;
        } catch (err) {
          const elapsed = performance.now() - start;
          req.sqlLogs.push(
            formatSqlLog(sql, params, elapsed, 0, 'ERROR', {
              errno: err.errno || null,
              sqlState: err.sqlState || null,
              errorMessage: err.sqlMessage || err.message,
            })
          );
          err.sqlLogs = req.sqlLogs;
          throw err;
        }
      },
    };

    try {
      const beginStart = performance.now();
      await conn.beginTransaction();
      req.sqlLogs.push(formatSqlLog('BEGIN', [], performance.now() - beginStart, 0, 'OK'));

      const result = await work(tx);

      const commitStart = performance.now();
      await conn.commit();
      req.sqlLogs.push(formatSqlLog('COMMIT', [], performance.now() - commitStart, 0, 'OK'));
      return result;
    } catch (err) {
      const rbStart = performance.now();
      try {
        await conn.rollback();
        req.sqlLogs.push(formatSqlLog('ROLLBACK', [], performance.now() - rbStart, 0, 'OK'));
      } catch (_) {
        // Ignore rollback failure
      }
      err.sqlLogs = req.sqlLogs;
      throw err;
    } finally {
      conn.release();
    }
  };

  next();
}

function sendSuccess(req, res, data, status = 200) {
  return res.status(status).json({
    ok: true,
    data,
    _sqlLogs: req.sqlLogs || [],
  });
}

module.exports = {
  pool,
  getDbConfig,
  attachSqlSpy,
  sendSuccess,
};
