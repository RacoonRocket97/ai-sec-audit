const asyncHandler = require('../utils/asyncHandler');
const projectService = require('../services/project.service');

// GET /api/projects -> 200 { data: Project[], meta }
const list = asyncHandler(async (req, res) => {
  const result = await projectService.list(req.user.id, req.query);
  res.json(result);
});

// GET /api/projects/:id -> 200 { data: Project }
const getOne = asyncHandler(async (req, res) => {
  const project = await projectService.getById(req.user.id, req.params.id);
  res.json({ data: project });
});

// POST /api/projects -> 201 { data: Project }
const create = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const project = await projectService.create(req.user.id, { name, description });
  res.status(201).json({ data: project });
});

// PUT /api/projects/:id -> 200 { data: Project }
const update = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const project = await projectService.update(req.user.id, req.params.id, { name, description });
  res.json({ data: project });
});

// DELETE /api/projects/:id -> 204
const remove = asyncHandler(async (req, res) => {
  await projectService.remove(req.user.id, req.params.id);
  res.status(204).end();
});

module.exports = { list, getOne, create, update, remove };
