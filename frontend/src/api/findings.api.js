import client from './client.js';

export const findingsApi = {
  list: (scanId, params) => client.get(`/scans/${scanId}/findings`, { params }).then((res) => res.data), // { data, meta }
  updateStatus: (id, status) => client.patch(`/findings/${id}`, { status }).then((res) => res.data.data),
};

// Same values as backend/src/utils/constants.js
export const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];
export const TOOLS = ['semgrep', 'gitleaks', 'bandit'];
export const CATEGORIES = [
  'secrets', 'prompt_injection', 'unsafe_code_exec', 'unsafe_deserialization', 'supply_chain', 'insecure_config', 'other',
];
export const FINDING_STATUSES = ['open', 'resolved', 'false_positive'];
