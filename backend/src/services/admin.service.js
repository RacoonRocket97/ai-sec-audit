// Admin-only business logic: system statistics, user management, overview of all scans.
// Access is restricted in the routes with requireRole('admin').
const { Op, fn, col } = require('sequelize');
const { User, Project, Scan, Finding } = require('../models');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildMeta, likePattern } = require('../utils/pagination');
const { SCAN_STATUSES, SEVERITIES } = require('../utils/constants');

// SELECT <field>, COUNT(*) ... GROUP BY <field>  ->  { value: count, ... } (missing values = 0)
async function countBy(Model, field, values) {
  const rows = await Model.findAll({
    attributes: [field, [fn('COUNT', col('id')), 'count']],
    group: [field],
    raw: true,
  });
  const result = Object.fromEntries(values.map((v) => [v, 0]));
  rows.forEach((r) => { result[r[field]] = Number(r.count); });
  return result;
}

async function stats() {
  const [users, activeUsers, projects, scans, scansByStatus, findingsBySeverity] = await Promise.all([
    User.count(),
    User.count({ where: { isActive: true } }),
    Project.count(),
    Scan.count(),
    countBy(Scan, 'status', SCAN_STATUSES),
    countBy(Finding, 'severity', SEVERITIES),
  ]);
  return { users, activeUsers, projects, scans, scansByStatus, findingsBySeverity };
}

async function listUsers(query) {
  const pagination = parsePagination(query);
  const where = {};
  if (query.search) {
    const pattern = likePattern(query.search);
    where[Op.or] = [{ name: { [Op.like]: pattern } }, { email: { [Op.like]: pattern } }];
  }
  if (query.role) where.role = query.role;
  if (query.isActive !== undefined) where.isActive = query.isActive === 'true';

  const order = (query.order || 'desc').toUpperCase();
  const { rows, count } = await User.findAndCountAll({
    where,
    order: [[query.sort || 'createdAt', order], ['id', order]],
    limit: pagination.limit,
    offset: pagination.offset,
  });

  // number of projects per user on this page
  const counts = await Project.findAll({
    attributes: ['userId', [fn('COUNT', col('id')), 'count']],
    where: { userId: rows.map((u) => u.id) },
    group: ['userId'],
    raw: true,
  });
  const byUser = Object.fromEntries(counts.map((c) => [c.userId, Number(c.count)]));

  return {
    data: rows.map((u) => ({ ...u.toJSON(), projectCount: byUser[u.id] || 0 })),
    meta: buildMeta(pagination, count),
  };
}

async function findUser(userId) {
  const user = await User.findByPk(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

// An admin cannot demote, deactivate or delete themselves -> the system always keeps an admin.
function preventSelfChange(adminId, userId, action) {
  if (Number(adminId) === Number(userId)) {
    throw ApiError.conflict(`You cannot ${action} your own account`);
  }
}

async function updateUser(adminId, userId, { role, isActive }) {
  preventSelfChange(adminId, userId, 'change the role or status of');
  const user = await findUser(userId);
  const changes = {};
  if (role !== undefined) changes.role = role;
  if (isActive !== undefined) changes.isActive = isActive;
  await user.update(changes);
  return user;
}

async function deleteUser(adminId, userId) {
  preventSelfChange(adminId, userId, 'delete');
  const user = await findUser(userId);
  await user.destroy(); // projects, scans and findings removed by CASCADE
}

async function listScans(query) {
  const pagination = parsePagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  const order = (query.order || 'desc').toUpperCase();

  const { rows, count } = await Scan.findAndCountAll({
    where,
    include: [{
      model: Project,
      as: 'project',
      attributes: ['id', 'name'],
      include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] }],
    }],
    order: [['createdAt', order], ['id', order]],
    limit: pagination.limit,
    offset: pagination.offset,
  });

  const data = rows.map((scan) => {
    const json = scan.toJSON();
    const { owner, ...project } = json.project;
    return { ...json, project, owner };
  });
  return { data, meta: buildMeta(pagination, count) };
}

module.exports = { stats, listUsers, updateUser, deleteUser, listScans };
