const MYSQL_ERROR_MAP = {
  1062: {
    status: 409,
    code: 'ER_DUP_ENTRY',
    message: 'Duplicate entry violates UNIQUE constraint',
  },
  1451: {
    status: 409,
    code: 'ER_ROW_IS_REFERENCED_2',
    message: 'Cannot delete record: referenced by active child records via FOREIGN KEY',
  },
  1452: {
    status: 400,
    code: 'ER_NO_REFERENCED_ROW_2',
    message: 'Invalid Foreign Key reference',
  },
  3819: {
    status: 400,
    code: 'ER_CHECK_CONSTRAINT_VIOLATED',
    message: 'Value violates database CHECK constraint',
  },
};

function createHttpError(status, message, code = 'BAD_REQUEST') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function errorHandler(err, req, res, _next) {
  const mapped = err.errno ? MYSQL_ERROR_MAP[err.errno] : null;
  const status = mapped ? mapped.status : err.status || 500;
  const code = mapped ? mapped.code : err.code || 'INTERNAL_SERVER_ERROR';
  const message = mapped ? mapped.message : err.message || 'Unexpected server error';

  res.status(status).json({
    ok: false,
    error: {
      code,
      errno: err.errno || null,
      sqlState: err.sqlState || null,
      message,
      detail: err.sqlMessage || err.message || null,
    },
    _sqlLogs: err.sqlLogs || req.sqlLogs || [],
  });
}

module.exports = {
  MYSQL_ERROR_MAP,
  createHttpError,
  errorHandler,
};
