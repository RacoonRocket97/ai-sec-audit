// Gitleaks JSON (array of leaks) -> normalized findings. Every leak is critical.
const { relativePath, parseJson } = require('./common');

const RECOMMENDATION =
  'Revoke this secret immediately, remove it from the code and Git history, and load it from an environment variable or secret manager.';

function parseGitleaks(stdout) {
  if (!stdout.trim()) return []; // no leaks -> empty output
  const leaks = parseJson(stdout, 'gitleaks');
  if (!Array.isArray(leaks)) return [];
  return leaks.map((l) => ({
    tool: 'gitleaks',
    ruleCode: l.RuleID || 'secret',
    title: `Secret detected: ${l.RuleID || 'unknown type'}`,
    severity: 'critical',
    category: 'secrets',
    filePath: relativePath(l.File),
    line: l.StartLine ?? null,
    endLine: l.EndLine ?? null,
    snippet: l.Match || null, // already redacted by --redact
    recommendation: RECOMMENDATION,
  }));
}

module.exports = parseGitleaks;
