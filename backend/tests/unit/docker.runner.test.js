const { buildDockerArgs } = require('../../src/services/scanner/docker.runner');

describe('docker runner isolation flags', () => {
  const args = buildDockerArgs({
    name: 'aisec-scan-1-bandit',
    image: 'aisec-bandit:latest',
    mounts: [{ source: '/work/1/src', target: '/src' }],
    command: ['-r', '/src'],
  });
  const joined = args.join(' ');

  it('runs without network, with limits and without capabilities', () => {
    expect(joined).toContain('--network none');
    expect(joined).toContain('--memory 1g');
    expect(joined).toContain('--pids-limit 256');
    expect(joined).toContain('--cap-drop ALL');
    expect(joined).toContain('--security-opt no-new-privileges');
    expect(args).toContain('--rm');
  });

  it('mounts the source code read-only', () => {
    expect(joined).toContain('--mount type=bind,source=/work/1/src,target=/src,readonly');
  });

  it('puts the image before the scanner command', () => {
    expect(args.slice(-3)).toEqual(['aisec-bandit:latest', '-r', '/src']);
  });
});
