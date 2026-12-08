const asyncHandler = require('../utils/asyncHandler');
const scanService = require('../services/scan.service');

// POST /api/projects/:projectId/scans (multipart "archive") -> 202 { data: Scan }
// 202 Accepted = the scan was queued and will finish later; the client polls GET /api/scans/:id
const create = asyncHandler(async (req, res) => {
  const scan = await scanService.create(req.user.id, req.params.projectId, req.file);
  res.status(202).json({ data: scan });
});

// GET /api/projects/:projectId/scans -> 200 { data: Scan[], meta }
const listForProject = asyncHandler(async (req, res) => {
  const result = await scanService.listForProject(req.user.id, req.params.projectId, req.query);
  res.json(result);
});

// GET /api/scans/:id -> 200 { data: Scan & { project } }
const getOne = asyncHandler(async (req, res) => {
  const scan = await scanService.findOwnedScan(req.user.id, req.params.id);
  res.json({ data: scan });
});

// DELETE /api/scans/:id -> 204
const remove = asyncHandler(async (req, res) => {
  await scanService.remove(req.user.id, req.params.id);
  res.status(204).end();
});

module.exports = { create, listForProject, getOne, remove };
