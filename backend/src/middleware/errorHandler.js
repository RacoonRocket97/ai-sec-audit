// Central error handler: the ONLY place that turns errors into HTTP responses.
// Known errors -> their status + code. Unknown errors -> generic 500 (details only in server log).
const { UniqueConstraintError } = require('sequelize');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function send(res, status, code, message, details) {
  const error = { code, message };
  if (details && details.length) error.details = details;
  res.status(status).json({ error });
}

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return send(res, err.status, err.code, err.message, err.details);
  }

  // errors produced by express.json()
  if (err.type === 'entity.parse.failed') {
    return send(res, 400, 'BAD_REQUEST', 'Malformed JSON body');
  }
  if (err.type === 'entity.too.large') {
    return send(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  // DB unique index violated (e.g. two requests creating the same email at the same time)
  if (err instanceof UniqueConstraintError) {
    return send(res, 409, 'CONFLICT', 'Resource already exists');
  }

  if (!env.isTest) console.error(err);
  return send(res, 500, 'INTERNAL_ERROR', 'Internal server error');
};
