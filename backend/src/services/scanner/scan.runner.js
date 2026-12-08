// Runs scans in the background (DECISIONS D7):
//   queued -> running -> completed | failed
// A small in-memory queue limits how many scans run at the same time.
const fs = require('fs');
const path = require('path');
const env = require('../../config/env');
const { sequelize, Scan, Finding } = require('../../models');
const { extractZipSafely } = require('./zip.service');
const { runTool } = require('./tools');
const ScanError = require('./ScanError');
const { redactFinding } = require('../../utils/redact');

const queue = [];
let running = 0;

fs.mkdirSync(env.storage.workspacesDir, { recursive: true });

// Reads the reported line(s) from the extracted source (max 3 lines),
// only from files inside the workspace.
function attachSnippets(findings, srcDir) {
  const cache = new Map();
  const root = path.resolve(srcDir);

  const readLines = (relPath) => {
    if (!cache.has(relPath)) {
      const full = path.resolve(root, relPath);
      let lines = null;
      if (full.startsWith(root + path.sep)) {
        try {
          lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
        } catch {
          lines = null;
        }
      }
      cache.set(relPath, lines);
    }
    return cache.get(relPath);
  };

  return findings.map((f) => {
    if (f.snippet || !f.line) return f;
    const lines = readLines(f.filePath);
    if (!lines) return f;
    const end = Math.min(f.endLine || f.line, f.line + 2);
    const snippet = lines.slice(f.line - 1, end).join('\n').trim();
    return { ...f, snippet: snippet || null };
  });
}

function countBySeverity(findings) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  findings.forEach((f) => { counts[f.severity] += 1; });
  return counts;
}

async function runScan({ scanId, zipPath }) {
  const workDir = path.join(env.storage.workspacesDir, String(scanId));
  const srcDir = path.join(workDir, 'src');

  try {
    const scan = await Scan.findByPk(scanId);
    if (!scan) return;
    await scan.update({ status: 'running', startedAt: new Date() });

    try {
      extractZipSafely(zipPath, srcDir);

      // run each enabled scanner; one failing scanner does not stop the others
      let findings = [];
      const toolErrors = [];
      for (const toolName of env.scan.enabledTools) {
        try {
          findings.push(...(await runTool(toolName, srcDir, scanId)));
        } catch (err) {
          toolErrors.push(`${toolName}: ${err instanceof ScanError ? err.message : 'unexpected error'}`);
          if (!(err instanceof ScanError) && !env.isTest) console.error(err);
        }
      }
      if (toolErrors.length === env.scan.enabledTools.length) {
        throw new ScanError(`All scanners failed. ${toolErrors.join('; ')}`);
      }

      const notes = [...toolErrors];
      if (findings.length > env.scan.maxFindings) {
        notes.push(`Only the first ${env.scan.maxFindings} of ${findings.length} findings were saved`);
        findings = findings.slice(0, env.scan.maxFindings);
      }

      findings = attachSnippets(findings, srcDir).map(redactFinding);
      const counts = countBySeverity(findings);

      await sequelize.transaction(async (transaction) => {
        await Finding.bulkCreate(
          findings.map(({ endLine, ...f }) => ({ ...f, scanId })),
          { transaction },
        );
        await scan.update(
          {
            status: 'completed',
            finishedAt: new Date(),
            totalFindings: findings.length,
            criticalCount: counts.critical,
            highCount: counts.high,
            mediumCount: counts.medium,
            lowCount: counts.low,
            infoCount: counts.info,
            errorMessage: notes.length ? `Partial results. ${notes.join('; ')}` : null,
          },
          { transaction },
        );
      });
    } catch (err) {
      if (!(err instanceof ScanError) && !env.isTest) console.error(err);
      await scan.update({
        status: 'failed',
        finishedAt: new Date(),
        errorMessage: err instanceof ScanError ? err.message : 'Unexpected error during the scan',
      });
    }
  } catch (err) {
    // e.g. the scan row was deleted together with its user meanwhile
    if (!env.isTest) console.error(`Scan ${scanId}:`, err.message);
  } finally {
    // never keep uploaded code (DECISIONS D15)
    fs.rmSync(workDir, { recursive: true, force: true });
    fs.rmSync(zipPath, { force: true });
  }
}

function drain() {
  while (running < env.scan.maxConcurrent && queue.length > 0) {
    const job = queue.shift();
    running += 1;
    runScan(job).finally(() => {
      running -= 1;
      drain();
    });
  }
}

function enqueue(scanId, zipPath) {
  queue.push({ scanId, zipPath });
  drain();
}

// Called on server start: scans that were queued/running when the server stopped can never finish.
async function recoverStaleScans() {
  await Scan.update(
    { status: 'failed', finishedAt: new Date(), errorMessage: 'Server restarted during the scan' },
    { where: { status: ['queued', 'running'] } },
  );
  fs.rmSync(env.storage.workspacesDir, { recursive: true, force: true });
  fs.mkdirSync(env.storage.workspacesDir, { recursive: true });
}

module.exports = { enqueue, runScan, recoverStaleScans, attachSnippets };
