const asyncHandler = require('../utils/asyncHandler');
const adminService = require('../services/admin.service');

// GET /api/admin/stats
const stats = asyncHandler(async (req, res) => {
  res.json({ data: await adminService.stats() });
});

// GET /api/admin/users
const listUsers = asyncHandler(async (req, res) => {
  res.json(await adminService.listUsers(req.query));
});

// PATCH /api/admin/users/:id { role?, isActive? }
const updateUser = asyncHandler(async (req, res) => {
  const { role, isActive } = req.body;
  const user = await adminService.updateUser(req.user.id, req.params.id, { role, isActive });
  res.json({ data: user });
});

// DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  await adminService.deleteUser(req.user.id, req.params.id);
  res.status(204).end();
});

// GET /api/admin/scans
const listScans = asyncHandler(async (req, res) => {
  res.json(await adminService.listScans(req.query));
});

module.exports = { stats, listUsers, updateUser, deleteUser, listScans };
