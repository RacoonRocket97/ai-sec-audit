// Validation rules for /api/admin (API.md 2.6).
const { body, query } = require('express-validator');
const { idParam, listQuery, enumQuery } = require('./common.validators');
const { ROLES, SCAN_STATUSES } = require('../utils/constants');

module.exports = {
  listUsers: [
    ...listQuery(['createdAt', 'name', 'email']),
    enumQuery('role', ROLES),
    query('isActive').optional().isIn(['true', 'false']).withMessage('isActive must be true or false'),
  ],
  updateUser: [
    idParam(),
    body('role').optional().isIn(ROLES).withMessage(`role must be one of: ${ROLES.join(', ')}`),
    body('isActive').optional().isBoolean({ strict: true }).withMessage('isActive must be true or false'),
    body().custom((value) => {
      if (value?.role === undefined && value?.isActive === undefined) {
        throw new Error('Provide role and/or isActive');
      }
      return true;
    }),
  ],
  deleteUser: [idParam()],
  listScans: [...listQuery(['createdAt'], { search: false }), enumQuery('status', SCAN_STATUSES)],
};
