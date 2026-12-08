// Business logic for projects. Every function takes the current user's id:
// a user can only see and change their OWN projects (others -> 404, DECISIONS D11).
const { Op } = require('sequelize');
const { Project, Scan } = require('../models');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildMeta, likePattern } = require('../utils/pagination');

const ACTIVE_SCAN_STATUSES = ['queued', 'running'];

// Adds scanCount and lastScan (latest scan summary) to each project.
async function withScanSummary(projects) {
  if (projects.length === 0) return [];
  const scans = await Scan.findAll({
    where: { projectId: projects.map((p) => p.id) },
    attributes: ['id', 'projectId', 'status', 'totalFindings', 'createdAt'],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
  });

  return projects.map((project) => {
    const own = scans.filter((s) => s.projectId === project.id);
    const last = own[0];
    return {
      ...project.toJSON(),
      scanCount: own.length,
      lastScan: last
        ? { id: last.id, status: last.status, totalFindings: last.totalFindings, createdAt: last.createdAt }
        : null,
    };
  });
}

// Loads a project that belongs to the user, or throws 404. Reused by scans (Stage 5).
async function findOwnedProject(userId, projectId) {
  const project = await Project.findOne({ where: { id: projectId, userId } });
  if (!project) throw ApiError.notFound('Project not found');
  return project;
}

async function ensureUniqueName(userId, name, exceptId) {
  const where = { userId, name };
  if (exceptId) where.id = { [Op.ne]: exceptId };
  if (await Project.findOne({ where })) {
    throw ApiError.conflict('You already have a project with this name');
  }
}

async function list(userId, query) {
  const pagination = parsePagination(query);
  const where = { userId };
  if (query.search) where.name = { [Op.like]: likePattern(query.search) };

  const sort = query.sort || 'createdAt';
  const order = (query.order || 'desc').toUpperCase();

  const { rows, count } = await Project.findAndCountAll({
    where,
    order: [[sort, order], ['id', order]],
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return { data: await withScanSummary(rows), meta: buildMeta(pagination, count) };
}

async function getById(userId, projectId) {
  const project = await findOwnedProject(userId, projectId);
  const [result] = await withScanSummary([project]);
  return result;
}

async function create(userId, { name, description }) {
  await ensureUniqueName(userId, name);
  const project = await Project.create({ userId, name, description: description || null });
  const [result] = await withScanSummary([project]);
  return result;
}

async function update(userId, projectId, { name, description }) {
  const project = await findOwnedProject(userId, projectId);
  await ensureUniqueName(userId, name, project.id);
  await project.update({ name, description: description || null });
  const [result] = await withScanSummary([project]);
  return result;
}

async function remove(userId, projectId) {
  const project = await findOwnedProject(userId, projectId);
  const activeScan = await Scan.findOne({
    where: { projectId: project.id, status: ACTIVE_SCAN_STATUSES },
  });
  if (activeScan) {
    throw ApiError.conflict('Wait until the running scan finishes before deleting the project', 'SCAN_IN_PROGRESS');
  }
  await project.destroy(); // scans and findings are deleted by ON DELETE CASCADE
}

module.exports = { list, getById, create, update, remove, findOwnedProject, ACTIVE_SCAN_STATUSES };
