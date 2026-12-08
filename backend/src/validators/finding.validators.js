// Validation rules for findings (API.md 2.5).
const { body } = require('express-validator');
const { idParam, listQuery, enumQuery } = require('./common.validators');
const { SEVERITIES, TOOLS, CATEGORIES, FINDING_STATUSES } = require('../utils/constants');

module.exports = {
  list: [
    idParam('scanId'),
    ...listQuery(['severity', 'filePath', 'tool', 'createdAt']),
    enumQuery('severity', SEVERITIES),
    enumQuery('tool', TOOLS),
    enumQuery('category', CATEGORIES),
    enumQuery('status', FINDING_STATUSES),
  ],
  updateStatus: [
    idParam(),
    body('status')
      .exists({ values: 'falsy' }).withMessage('Status is required').bail()
      .isIn(FINDING_STATUSES).withMessage(`Status must be one of: ${FINDING_STATUSES.join(', ')}`),
  ],
};
