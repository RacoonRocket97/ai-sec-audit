// Semgrep JSON -> normalized findings.
// Our rules put the code/severity/category/recommendation into "metadata".
const { semgrepSeverity, semgrepCategory } = require('../../../utils/severity');
const { relativePath, parseJson } = require('./common');

function parseSemgrep(stdout) {
  const report = parseJson(stdout, 'semgrep');
  return (report.results || []).map((r) => {
    const metadata = r.extra?.metadata || {};
    const lines = r.extra?.lines;
    return {
      tool: 'semgrep',
      ruleCode: metadata.code || String(r.check_id).split('.').pop(),
      title: String(r.extra?.message || r.check_id).split('\n')[0],
      severity: semgrepSeverity(metadata, r.extra?.severity),
      category: semgrepCategory(metadata),
      filePath: relativePath(r.path),
      line: r.start?.line ?? null,
      endLine: r.end?.line ?? null,
      // Semgrep without login returns "requires login" here; the runner reads the line from the file instead
      snippet: lines && lines !== 'requires login' ? lines : null,
      recommendation: metadata.recommendation || null,
    };
  });
}

module.exports = parseSemgrep;
