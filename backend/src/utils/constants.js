// Allowed values for enum columns. Used by models and validators so they never disagree.
// (Migrations keep their own copy on purpose: a migration must not change after it has run.)
const ROLES = ['user', 'admin'];
const SCAN_STATUSES = ['queued', 'running', 'completed', 'failed'];
const TOOLS = ['semgrep', 'gitleaks', 'bandit'];
const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info']; // most -> least severe
const CATEGORIES = [
  'secrets',
  'prompt_injection',
  'unsafe_code_exec',
  'unsafe_deserialization',
  'supply_chain',
  'insecure_config',
  'other',
];
const FINDING_STATUSES = ['open', 'resolved', 'false_positive'];

module.exports = { ROLES, SCAN_STATUSES, TOOLS, SEVERITIES, CATEGORIES, FINDING_STATUSES };
