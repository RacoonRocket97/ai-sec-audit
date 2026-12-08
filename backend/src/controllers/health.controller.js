const asyncHandler = require('../utils/asyncHandler');
const healthService = require('../services/health.service');

// GET /api/health -> 200 when DB is up, 503 when it is down
const getHealth = asyncHandler(async (req, res) => {
  const db = await healthService.checkDatabase();
  const ok = db === 'up';
  res.status(ok ? 200 : 503).json({ data: { status: ok ? 'ok' : 'degraded', db } });
});

module.exports = { getHealth };
