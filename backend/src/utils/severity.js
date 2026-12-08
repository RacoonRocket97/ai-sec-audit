// Converts each scanner's own severity / test ids into our normalized values (DATABASE.md 3).
const { SEVERITIES, CATEGORIES } = require('./constants');

// used for "sort by severity" (critical first)
const SEVERITY_RANK = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };

function semgrepSeverity(metadata = {}, level) {
  if (SEVERITIES.includes(metadata.severity)) return metadata.severity;
  return { ERROR: 'high', WARNING: 'medium', INFO: 'low' }[level] || 'info';
}

function semgrepCategory(metadata = {}) {
  return CATEGORIES.includes(metadata.category) ? metadata.category : 'other';
}

function banditSeverity(level) {
  return { HIGH: 'high', MEDIUM: 'medium', LOW: 'low' }[level] || 'info';
}

const BANDIT_CATEGORIES = {
  unsafe_deserialization: ['B301', 'B302', 'B403', 'B506', 'B614'],
  unsafe_code_exec: ['B102', 'B307', 'B602', 'B603', 'B604', 'B605', 'B606', 'B607', 'B609'],
  secrets: ['B105', 'B106', 'B107'],
  insecure_config: ['B104', 'B108', 'B113', 'B201', 'B324', 'B501', 'B502', 'B503', 'B504', 'B505'],
};

function banditCategory(testId) {
  const found = Object.entries(BANDIT_CATEGORIES).find(([, ids]) => ids.includes(testId));
  return found ? found[0] : 'other';
}

module.exports = { SEVERITY_RANK, semgrepSeverity, semgrepCategory, banditSeverity, banditCategory };
