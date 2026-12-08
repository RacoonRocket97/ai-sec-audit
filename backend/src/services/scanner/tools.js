// The three scanners: how to run each container and how to parse its output.
const env = require('../../config/env');
const { runContainer } = require('./docker.runner');
const ScanError = require('./ScanError');
const parseSemgrep = require('./parsers/semgrep.parser');
const parseGitleaks = require('./parsers/gitleaks.parser');
const parseBandit = require('./parsers/bandit.parser');

const TOOLS = {
  semgrep: {
    parse: parseSemgrep,
    container: (srcDir) => ({
      image: env.scan.images.semgrep,
      mounts: [
        { source: srcDir, target: '/src' },
        { source: env.scan.rulesDir, target: '/rules' },
      ],
      envVars: { SEMGREP_SEND_METRICS: 'off' },
      command: [
        'semgrep', 'scan',
        '--config', '/rules/ai-security.yml', // only our local AI rules (no network)
        '--json', '--metrics=off', '--disable-version-check', '--quiet', '--no-git-ignore',
        '/src',
      ],
    }),
  },
  gitleaks: {
    parse: parseGitleaks,
    container: (srcDir) => ({
      image: env.scan.images.gitleaks,
      mounts: [{ source: srcDir, target: '/src' }],
      command: [
        'dir', '/src',
        '--report-format', 'json', '--report-path', '/dev/stdout',
        '--redact', '--no-banner', '--exit-code', '0', '--log-level', 'error',
      ],
    }),
  },
  bandit: {
    parse: parseBandit,
    container: (srcDir) => ({
      image: env.scan.images.bandit,
      mounts: [{ source: srcDir, target: '/src' }],
      command: ['-r', '/src', '-f', 'json', '-q', '--exit-zero'],
    }),
  },
};

// Runs one tool for a scan and returns normalized findings.
async function runTool(toolName, srcDir, scanId) {
  const tool = TOOLS[toolName];
  if (!tool) throw new ScanError(`unknown scanner "${toolName}"`);

  const { stdout, stderr, exitCode } = await runContainer({
    name: `aisec-scan-${scanId}-${toolName}`,
    ...tool.container(srcDir),
  });

  if (!stdout.trim() && exitCode !== 0) {
    const lastLine = String(stderr).trim().split('\n').pop() || `exit code ${exitCode}`;
    throw new ScanError(lastLine.slice(0, 200));
  }
  return tool.parse(stdout);
}

module.exports = { TOOLS, runTool };
