// Removes secret values from finding text before it is stored (DECISIONS D16):
// the platform must not become a database of leaked keys.
const KEY_PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{20,}/g, // Anthropic
  /sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/g, // OpenAI
  /hf_[A-Za-z0-9]{20,}/g, // Hugging Face
  /gh[pousr]_[A-Za-z0-9]{30,}/g, // GitHub
  /(?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z0-9]{16}/g, // AWS key id
  /xox[abprs]-[A-Za-z0-9-]{10,}/g, // Slack
  /AIza[0-9A-Za-z_-]{35}/g, // Google
];

function maskKnownKeys(text) {
  return KEY_PATTERNS.reduce((t, re) => t.replace(re, 'REDACTED'), text);
}

// "abc123" / 'abc123' -> "REDACTED"  and  KEY=value -> KEY=REDACTED
function maskLiterals(text) {
  return text
    .replace(/(["'`])(?:(?!\1).){4,}\1/g, '$1REDACTED$1')
    .replace(/^(\s*[A-Za-z_][A-Za-z0-9_]*\s*[=:]\s*)([^\s"'`]{4,})\s*$/gm, '$1REDACTED'); // whole-line KEY=value only
}

function truncate(text, max) {
  if (text == null) return null;
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

// Applies redaction to a normalized finding. For "secrets" findings every literal is masked.
function redactFinding(finding) {
  let { title, snippet } = finding;
  title = maskKnownKeys(title || '');
  snippet = snippet ? maskKnownKeys(snippet) : snippet;
  if (finding.category === 'secrets') {
    title = maskLiterals(title);
    snippet = snippet ? maskLiterals(snippet) : snippet;
  }
  return { ...finding, title: truncate(title, 255), snippet: truncate(snippet, 500) };
}

module.exports = { redactFinding, maskKnownKeys, maskLiterals };
