const asyncHandler = require('../utils/asyncHandler');
const findingService = require('../services/finding.service');

// GET /api/scans/:scanId/findings -> 200 { data: Finding[], meta }
const list = asyncHandler(async (req, res) => {
  const result = await findingService.list(req.user.id, req.params.scanId, req.query);
  res.json(result);
});

// PATCH /api/findings/:id { status } -> 200 { data: Finding }
const updateStatus = asyncHandler(async (req, res) => {
  const finding = await findingService.updateStatus(req.user.id, req.params.id, req.body.status);
  res.json({ data: finding });
});

module.exports = { list, updateStatus };
