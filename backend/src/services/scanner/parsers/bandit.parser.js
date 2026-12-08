// Bandit JSON -> normalized findings.
const { banditSeverity, banditCategory } = require('../../../utils/severity');
const { relativePath, parseJson } = require('./common');

function parseBandit(stdout) {
  const report = parseJson(stdout, 'bandit');
  return (report.results || []).map((r) => ({
    tool: 'bandit',
    ruleCode: r.test_id,
    title: r.issue_text,
    severity: banditSeverity(r.issue_severity),
    category: banditCategory(r.test_id),
    filePath: relativePath(r.filename),
    line: r.line_number ?? null,
    endLine: r.line_number ?? null,
    snippet: null, // read from the source file by the runner (Bandit's "code" has line numbers mixed in)
    recommendation: r.more_info ? `Bandit check ${r.test_name}. Details: ${r.more_info}` : null,
  }));
}

module.exports = parseBandit;
