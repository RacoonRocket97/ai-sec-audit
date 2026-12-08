// Shared pagination helpers for list endpoints (API.md 1.3).
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// Converts ?page=&limit= into numbers + SQL offset (values were already validated).
function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_LIMIT));
  return { page, limit, offset: (page - 1) * limit };
}

// meta object returned with every list: { page, limit, total, totalPages }
function buildMeta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

// Escapes % and _ so user search text is matched literally inside LIKE '%...%'.
function likePattern(text) {
  return `%${String(text).replace(/[\\%_]/g, '\\$&')}%`;
}

module.exports = { parsePagination, buildMeta, likePattern, DEFAULT_LIMIT, MAX_LIMIT };
