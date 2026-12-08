// Full scan pipeline (extract -> run tools -> parse -> redact -> save) with Docker mocked:
// the "containers" return the real fixture outputs.
jest.mock('../../src/services/scanner/docker.runner', () => ({ runContainer: jest.fn() }));

const fs = require('fs');
const path = require('path');
const { runContainer } = require('../../src/services/scanner/docker.runner');
const ScanError = require('../../src/services/scanner/ScanError');
const { runScan } = require('../../src/services/scanner/scan.runner');
const { Project, Scan, Finding } = require('../../src/models');
const env = require('../../src/config/env');
const { resetDb, closeDb } = require('../helpers/db');
const { createUser } = require('../helpers/auth');
const { makeZip, makeZipWithEntryName } = require('../helpers/zips');

const fixture = (name) => fs.readFileSync(path.join(__dirname, '../fixtures', name), 'utf8');
const OUTPUT = { semgrep: fixture('semgrep.json'), gitleaks: fixture('gitleaks.json'), bandit: fixture('bandit.json') };
const toolOf = (opts) => opts.name.split('-').pop(); // aisec-scan-<id>-<tool>

// minimal source files so snippets can be read from disk
const SOURCE = {
  'app/agent.py': `${'\n'.repeat(14)}    result = eval(code)\n`,
  'app/main.py': '\n\nDB_PASSWORD = "admin123"\n',
};

describe('scan runner', () => {
  let scan;

  beforeEach(async () => {
    await resetDb();
    const { user } = await createUser();
    const project = await Project.create({ userId: user.id, name: 'Runner test' });
    scan = await Scan.create({ projectId: project.id, originalFilename: 'app.zip', fileSize: 100 });
    runContainer.mockReset();
  });
  afterAll(closeDb);

  it('completes a scan, saves normalized findings and summary counts', async () => {
    runContainer.mockImplementation(async (opts) => ({ stdout: OUTPUT[toolOf(opts)], stderr: '', exitCode: 0 }));
    const zipPath = makeZip(SOURCE);

    await runScan({ scanId: scan.id, zipPath });
    await scan.reload();

    expect(scan.status).toBe('completed');
    expect(scan.totalFindings).toBe(27); // 11 semgrep + 5 gitleaks + 11 bandit
    expect(scan.criticalCount).toBe(3 + 5); // AI003, 2x AI004 + 5 leaks
    expect(scan.errorMessage).toBeNull();
    expect(await Finding.count({ where: { scanId: scan.id } })).toBe(27);

    const evalFinding = await Finding.findOne({ where: { scanId: scan.id, ruleCode: 'AI003' } });
    expect(evalFinding.snippet).toBe('result = eval(code)'); // read from the extracted file

    const password = await Finding.findOne({ where: { scanId: scan.id, ruleCode: 'B105', filePath: 'app/main.py' } });
    expect(password.snippet).not.toContain('admin123'); // redacted

    // uploaded zip and extracted code are deleted
    expect(fs.existsSync(zipPath)).toBe(false);
    expect(fs.existsSync(path.join(env.storage.workspacesDir, String(scan.id)))).toBe(false);
  });

  it('keeps partial results when one scanner fails', async () => {
    runContainer.mockImplementation(async (opts) => {
      if (toolOf(opts) === 'gitleaks') throw new ScanError('timed out after 120 s');
      return { stdout: OUTPUT[toolOf(opts)], stderr: '', exitCode: 0 };
    });
    await runScan({ scanId: scan.id, zipPath: makeZip(SOURCE) });
    await scan.reload();
    expect(scan.status).toBe('completed');
    expect(scan.totalFindings).toBe(22);
    expect(scan.errorMessage).toMatch(/gitleaks: timed out/);
  });

  it('fails when every scanner fails', async () => {
    runContainer.mockRejectedValue(new ScanError('Docker is not installed or not running'));
    await runScan({ scanId: scan.id, zipPath: makeZip(SOURCE) });
    await scan.reload();
    expect(scan.status).toBe('failed');
    expect(scan.errorMessage).toMatch(/All scanners failed/);
  });

  it('fails safely for a malicious archive without running scanners', async () => {
    await runScan({ scanId: scan.id, zipPath: makeZipWithEntryName('../../evil.py') });
    await scan.reload();
    expect(scan.status).toBe('failed');
    expect(scan.errorMessage).toMatch(/unsafe path/);
    expect(runContainer).not.toHaveBeenCalled();
  });
});
