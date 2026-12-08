// Business logic for scans. Ownership goes through the project: scan -> project -> user.
const fs = require('fs');
const path = require('path');
const { Project, Scan } = require('../models');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const projectService = require('./project.service');
const scanRunner = require('./scanner/scan.runner');

const { ACTIVE_SCAN_STATUSES } = projectService;

// Display name only (never used as a file path on the server).
function safeFilename(name) {
  const base = path.basename(String(name || 'upload.zip').replace(/\\/g, '/'));
  return base.replace(/[^\w.\- ()]/g, '_').slice(0, 255) || 'upload.zip';
}

async function create(userId, projectId, file) {
  try {
    const project = await projectService.findOwnedProject(userId, projectId);
    const active = await Scan.findOne({ where: { projectId: project.id, status: ACTIVE_SCAN_STATUSES } });
    if (active) throw ApiError.conflict('A scan is already in progress for this project', 'SCAN_IN_PROGRESS');

    const scan = await Scan.create({
      projectId: project.id,
      status: 'queued',
      originalFilename: safeFilename(file.originalname),
      fileSize: file.size,
    });
    scanRunner.enqueue(scan.id, file.path); // runs in the background
    return scan;
  } catch (err) {
    await fs.promises.rm(file.path, { force: true }); // do not keep files of rejected uploads
    throw err;
  }
}

async function listForProject(userId, projectId, query) {
  const project = await projectService.findOwnedProject(userId, projectId);
  const pagination = parsePagination(query);
  const where = { projectId: project.id };
  if (query.status) where.status = query.status;
  const order = (query.order || 'desc').toUpperCase();

  const { rows, count } = await Scan.findAndCountAll({
    where,
    order: [[query.sort || 'createdAt', order], ['id', order]],
    limit: pagination.limit,
    offset: pagination.offset,
  });
  return { data: rows, meta: buildMeta(pagination, count) };
}

// Loads a scan of the user (with project id + name) or throws 404. Reused by findings (Stage 6).
async function findOwnedScan(userId, scanId) {
  const scan = await Scan.findOne({
    where: { id: scanId },
    include: [{ model: Project, as: 'project', attributes: ['id', 'name'], where: { userId } }],
  });
  if (!scan) throw ApiError.notFound('Scan not found');
  return scan;
}

async function remove(userId, scanId) {
  const scan = await findOwnedScan(userId, scanId);
  if (ACTIVE_SCAN_STATUSES.includes(scan.status)) {
    throw ApiError.conflict('A running scan cannot be deleted', 'SCAN_IN_PROGRESS');
  }
  await scan.destroy(); // findings deleted by CASCADE
}

module.exports = { create, listForProject, findOwnedScan, remove, safeFilename };
