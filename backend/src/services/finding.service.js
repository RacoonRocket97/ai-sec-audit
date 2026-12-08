// Business logic for findings. Ownership: finding -> scan -> project -> user.
const { Op } = require('sequelize');
const { sequelize, Finding, Scan, Project } = require('../models');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildMeta, likePattern } = require('../utils/pagination');
const { SEVERITIES } = require('../utils/constants');
const scanService = require('./scan.service');

// FIELD(severity, 'critical', 'high', ...) gives 1 for critical, 2 for high, ...
const SEVERITY_ORDER = sequelize.literal(
  `FIELD(severity, ${SEVERITIES.map((s) => sequelize.escape(s)).join(', ')})`,
);

function buildOrder(sort = 'severity', order = 'desc') {
  if (sort === 'severity') {
    // "desc" = most severe first
    return [[SEVERITY_ORDER, order === 'desc' ? 'ASC' : 'DESC'], ['filePath', 'ASC'], ['line', 'ASC'], ['id', 'ASC']];
  }
  const dir = order.toUpperCase();
  return [[sort, dir], ['id', dir]];
}

async function list(userId, scanId, query) {
  const scan = await scanService.findOwnedScan(userId, scanId);
  const pagination = parsePagination(query);

  const where = { scanId: scan.id };
  ['severity', 'tool', 'category', 'status'].forEach((field) => {
    if (query[field]) where[field] = query[field];
  });
  if (query.search) {
    const pattern = likePattern(query.search);
    where[Op.or] = [
      { title: { [Op.like]: pattern } },
      { filePath: { [Op.like]: pattern } },
      { ruleCode: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Finding.findAndCountAll({
    where,
    order: buildOrder(query.sort, query.order),
    limit: pagination.limit,
    offset: pagination.offset,
  });
  return { data: rows, meta: buildMeta(pagination, count) };
}

// Triage: open | resolved | false_positive
async function updateStatus(userId, findingId, status) {
  const finding = await Finding.findOne({
    where: { id: findingId },
    include: [{
      model: Scan,
      as: 'scan',
      attributes: ['id'],
      required: true,
      include: [{ model: Project, as: 'project', attributes: ['id'], where: { userId }, required: true }],
    }],
  });
  if (!finding) throw ApiError.notFound('Finding not found');
  await finding.update({ status });

  const json = finding.toJSON();
  delete json.scan; // return the plain finding
  return json;
}

module.exports = { list, updateStatus };
