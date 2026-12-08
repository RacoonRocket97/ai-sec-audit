// Runs ONE scanner container and returns its output.
// Isolation (DECISIONS D6): no network, source mounted read-only, CPU/memory/process limits,
// no Linux capabilities, removed after it finishes, killed after a timeout.
// execFile passes arguments directly to "docker" (no shell) -> no command injection.
const { execFile } = require('child_process');
const env = require('../../config/env');
const ScanError = require('./ScanError');

function buildDockerArgs({ name, image, mounts = [], envVars = {}, command = [] }) {
  const args = [
    'run', '--rm',
    '--name', name,
    '--network', 'none',
    '--memory', '1g',
    '--cpus', '1',
    '--pids-limit', '256',
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges',
  ];
  for (const m of mounts) {
    args.push('--mount', `type=bind,source=${m.source},target=${m.target},readonly`);
  }
  for (const [key, value] of Object.entries(envVars)) {
    args.push('-e', `${key}=${value}`);
  }
  args.push(image, ...command);
  return args;
}

function killContainer(name) {
  execFile('docker', ['kill', name], { windowsHide: true }, () => {});
}

// Resolves with { stdout, stderr, exitCode }. Rejects with ScanError on timeout / missing Docker.
function runContainer(options) {
  const timeoutMs = options.timeoutMs ?? env.scan.timeoutMs;
  const args = buildDockerArgs(options);

  return new Promise((resolve, reject) => {
    execFile(
      'docker',
      args,
      { timeout: timeoutMs, maxBuffer: 50 * 1024 * 1024, windowsHide: true },
      (err, stdout, stderr) => {
        if (err && err.killed) {
          killContainer(options.name); // stopping the CLI does not stop the container
          return reject(new ScanError(`timed out after ${Math.round(timeoutMs / 1000)} s`));
        }
        if (err && err.code === 'ENOENT') {
          return reject(new ScanError('Docker is not installed or not running'));
        }
        return resolve({ stdout, stderr, exitCode: err ? err.code : 0 });
      },
    );
  });
}

module.exports = { runContainer, buildDockerArgs };
