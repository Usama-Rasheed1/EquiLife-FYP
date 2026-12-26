const AppError = require('../utils/AppError');

const send = (res, status, code, message, extra = {}) =>
  res.status(status).json({ ok: false, code, message, ...extra });

const notFound = (req, res) => send(res, 404, 'NOT_FOUND', 'That address does not exist.');

/** Turns every error into { ok: false, code, message }. Unknown errors never leak details. */
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.extra);
  if (err.type === 'entity.too.large') return send(res, 413, 'TOO_LARGE', 'That request is too large.');
  if (err.type === 'entity.parse.failed') return send(res, 400, 'INVALID_JSON', 'The request body is not valid JSON.');
  if (err.name === 'CastError') return send(res, 400, 'VALIDATION_ERROR', 'Some of the values are not valid.');
  if (err.name === 'ValidationError') {
    const errors = Object.entries(err.errors || {}).map(([field, e]) => ({ field, message: e.message }));
    return send(res, 400, 'VALIDATION_ERROR', 'Some of the values are not valid.', { errors });
  }
  if (err.name === 'VersionError' || err.code === 11000) {
    return send(res, 409, 'CONFLICT', 'That was already done or just changed. Refresh and try again.');
  }
  if (err.status >= 400 && err.status < 500) return send(res, err.status, 'BAD_REQUEST', 'That request is not valid.');

  console.error(`[error] ${req.method} ${req.baseUrl}${req.route ? req.route.path : ''}`, err);
  return send(res, 500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again.');
};

module.exports = { notFound, errorHandler };
