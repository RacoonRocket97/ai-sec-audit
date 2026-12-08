// Parsers tested with REAL scanner output (tests/fixtures, produced from the sample app;
// key-like values replaced with fake placeholders).
const fs = require('fs');
const path = require('path');
const parseSemgrep = require('../../src/services/scanner/parsers/semgrep.parser');
const parseGitleaks = require('../../src/services/scanner/parsers/gitleaks.parser');
const parseBandit = require('../../src/services/scanner/parsers/bandit.parser');
const { redactFinding } = require('../../src/utils/redact');
const { banditCategory, semgrepSeverity } = require('../../src/utils/severity');

const fixture = (name) => fs.readFileSync(path.join(__dirname, '../fixtures', name), 'utf8');

describe('scanner output parsers', () => {
  it('parses Semgrep results using our rule metadata', () => {
    const findings = parseSemgrep(fixture('semgrep.json'));
    expect(findings).toHaveLength(11);
    const codes = new Set(findings.map((f) => f.ruleCode));
    expect([...codes].sort()).toEqual(['AI001', 'AI002', 'AI003', 'AI004', 'AI005', 'AI006', 'AI007', 'AI008']);

    const evalFinding = findings.find((f) => f.ruleCode === 'AI003');
    expect(evalFinding).toMatchObject({
      tool: 'semgrep', severity: 'critical', category: 'unsafe_code_exec', filePath: 'app/agent.py', line: 15,
    });
    expect(evalFinding.snippet).toBeNull(); // "requires login" is not used as a snippet
    expect(evalFinding.recommendation).toMatch(/Never execute model output/);
  });

  it('parses Gitleaks leaks as critical secrets', () => {
    const findings = parseGitleaks(fixture('gitleaks.json'));
    expect(findings).toHaveLength(5);
    expect(findings.every((f) => f.severity === 'critical' && f.category === 'secrets')).toBe(true);
    expect(findings.map((f) => f.ruleCode)).toContain('openai-api-key');
    expect(findings.every((f) => !f.filePath.startsWith('/src'))).toBe(true);
  });

  it('returns no findings for empty Gitleaks output', () => {
    expect(parseGitleaks('')).toEqual([]);
  });

  it('parses Bandit results with mapped severity and category', () => {
    const findings = parseBandit(fixture('bandit.json'));
    expect(findings).toHaveLength(11);
    const pickle = findings.find((f) => f.ruleCode === 'B301');
    expect(pickle).toMatchObject({ severity: 'medium', category: 'unsafe_deserialization', filePath: 'models/loader.py' });
  });

  it('throws a readable error for broken output', () => {
    expect(() => parseSemgrep('{broken')).toThrow(/could not be read/);
  });

  it('maps severities and categories', () => {
    expect(semgrepSeverity({}, 'WARNING')).toBe('medium');
    expect(semgrepSeverity({ severity: 'critical' }, 'ERROR')).toBe('critical');
    expect(banditCategory('B105')).toBe('secrets');
    expect(banditCategory('B999')).toBe('other');
  });
});

describe('redaction of secrets in findings', () => {
  it('masks literals in secret findings and key patterns everywhere', () => {
    const secret = redactFinding({
      category: 'secrets',
      title: "Possible hardcoded password: 'hunter2hunter2'",
      snippet: 'DB_PASSWORD = "hunter2hunter2"\nTOKEN=abcd1234efgh',
    });
    expect(secret.title).not.toContain('hunter2');
    expect(secret.snippet).not.toContain('hunter2');
    expect(secret.snippet).not.toContain('abcd1234efgh');

    const fakeKey = `sk-${'a'.repeat(24)}`;
    const other = redactFinding({ category: 'unsafe_code_exec', title: 'x', snippet: `client = OpenAI(api_key="${fakeKey}")` });
    expect(other.snippet).not.toContain(fakeKey);
  });

  it('keeps code readable while hiding the value', () => {
    const f = redactFinding({ category: 'secrets', title: 't', snippet: `client = OpenAI(api_key="sk-${'b'.repeat(30)}")` });
    expect(f.snippet).toBe('client = OpenAI(api_key="REDACTED")');
  });

  it('truncates long snippets to 500 characters', () => {
    const f = redactFinding({ category: 'other', title: 't', snippet: 'x'.repeat(2000) });
    expect(f.snippet.length).toBe(500);
  });
});
