// Validation rules for scan endpoints (API.md 2.4).
const { idParam, listQuery, enumQuery } = require('./common.validators');
const { SCAN_STATUSES } = require('../utils/constants');

module.exports = {
  create: [idParam('projectId')],
  listForProject: [
    idParam('projectId'),
    ...listQuery(['createdAt', 'totalFindings'], { search: false }),
    enumQuery('status', SCAN_STATUSES),
  ],
  getOne: [idParam()],
  remove: [idParam()],
};
