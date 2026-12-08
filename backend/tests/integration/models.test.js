const { User, Project, Scan, Finding } = require('../../src/models');
const { resetDb, closeDb } = require('../helpers/db');

async function createChain() {
  const user = await User.create({ name: 'Model Test', email: 'Model@Test.local', passwordHash: 'x' });
  const project = await Project.create({ userId: user.id, name: 'Demo' });
  const scan = await Scan.create({ projectId: project.id, originalFilename: 'a.zip', fileSize: 10 });
  await Finding.create({
    scanId: scan.id, tool: 'semgrep', ruleCode: 'AI003', title: 't', severity: 'high', filePath: 'a.py',
  });
  return { user, project, scan };
}

describe('Database models', () => {
  beforeEach(resetDb);
  afterAll(closeDb);

  it('stores email lowercase and hides passwordHash in JSON', async () => {
    const { user } = await createChain();
    expect(user.email).toBe('model@test.local');
    expect(user.toJSON().passwordHash).toBeUndefined();
  });

  it('applies defaults (role, scan status, finding status)', async () => {
    const { user, scan } = await createChain();
    const finding = await Finding.findOne({ where: { scanId: scan.id } });
    expect(user.role).toBe('user');
    expect(scan.status).toBe('queued');
    expect(finding.status).toBe('open');
    expect(finding.category).toBe('other');
  });

  it('loads related data through associations', async () => {
    const { project } = await createChain();
    const loaded = await Project.findByPk(project.id, {
      include: [{ model: User, as: 'owner' }, { model: Scan, as: 'scans', include: ['findings'] }],
    });
    expect(loaded.owner.name).toBe('Model Test');
    expect(loaded.scans).toHaveLength(1);
    expect(loaded.scans[0].findings).toHaveLength(1);
  });

  it('deletes projects, scans and findings when a user is deleted (CASCADE)', async () => {
    const { user } = await createChain();
    await user.destroy();
    expect(await Project.count()).toBe(0);
    expect(await Scan.count()).toBe(0);
    expect(await Finding.count()).toBe(0);
  });

  it('rejects duplicate project names for the same user', async () => {
    const { user } = await createChain();
    await expect(Project.create({ userId: user.id, name: 'Demo' })).rejects.toThrow();
  });

  it('keeps each scan counter in its own column', async () => {
    const { project } = await createChain();
    const scan = await Scan.create({
      projectId: project.id, originalFilename: 'b.zip', fileSize: 1,
      totalFindings: 6, criticalCount: 1, highCount: 2, mediumCount: 3, lowCount: 0, infoCount: 0,
    });
    const reloaded = await Scan.findByPk(scan.id);
    expect(reloaded.totalFindings).toBe(6);
    expect(reloaded.criticalCount).toBe(1);
    expect(reloaded.highCount).toBe(2);
    expect(reloaded.mediumCount).toBe(3);
  });

  it('rejects duplicate emails', async () => {
    await createChain();
    await expect(User.create({ name: 'X', email: 'model@test.local', passwordHash: 'x' })).rejects.toThrow();
  });
});
