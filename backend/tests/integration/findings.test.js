const request = require('supertest');
const createApp = require('../../src/app');
const { Project, Scan, Finding } = require('../../src/models');
const { resetDb, closeDb } = require('../helpers/db');
const { createUser, bearer } = require('../helpers/auth');

const app = createApp();

const ROWS = [
  { tool: 'bandit', ruleCode: 'B105', title: 'Hardcoded password', severity: 'low', category: 'secrets', filePath: 'app/db.py', line: 5 },
  { tool: 'semgrep', ruleCode: 'AI003', title: 'LLM output passed to eval', severity: 'critical', category: 'unsafe_code_exec', filePath: 'app/agent.py', line: 15 },
  { tool: 'semgrep', ruleCode: 'AI002', title: 'Prompt injection', severity: 'high', category: 'prompt_injection', filePath: 'app/chat.py', line: 27 },
  { tool: 'gitleaks', ruleCode: 'openai-api-key', title: 'Secret detected', severity: 'critical', category: 'secrets', filePath: 'app/config.py', line: 2 },
  { tool: 'bandit', ruleCode: 'B506', title: 'Unsafe yaml load', severity: 'medium', category: 'unsafe_deserialization', filePath: 'app/settings.py', line: 6 },
];

describe('Findings API', () => {
  let owner;
  let other;
  let scan;

  beforeEach(async () => {
    await resetDb();
    owner = await createUser();
    other = await createUser();
    const project = await Project.create({ userId: owner.user.id, name: 'Findings test' });
    scan = await Scan.create({ projectId: project.id, status: 'completed', originalFilename: 'a.zip', fileSize: 1 });
    await Finding.bulkCreate(ROWS.map((r) => ({ ...r, scanId: scan.id })));
  });
  afterAll(closeDb);

  const list = (token, qs = '') => request(app).get(`/api/scans/${scan.id}/findings${qs}`).set(bearer(token));

  it('lists findings sorted by severity (critical first) by default', async () => {
    const res = await list(owner.token);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(5);
    expect(res.body.data.map((f) => f.severity)).toEqual(['critical', 'critical', 'high', 'medium', 'low']);
  });

  it('sorts least severe first with order=asc', async () => {
    const res = await list(owner.token, '?sort=severity&order=asc');
    expect(res.body.data[0].severity).toBe('low');
  });

  it('filters by severity, tool and category', async () => {
    const bySeverity = await list(owner.token, '?severity=critical');
    expect(bySeverity.body.data).toHaveLength(2);
    const combined = await list(owner.token, '?tool=semgrep&category=prompt_injection');
    expect(combined.body.data.map((f) => f.ruleCode)).toEqual(['AI002']);
  });

  it('searches in title, file path and rule code', async () => {
    expect((await list(owner.token, '?search=yaml')).body.data).toHaveLength(1);
    expect((await list(owner.token, '?search=agent.py')).body.data).toHaveLength(1);
    expect((await list(owner.token, '?search=B105')).body.data).toHaveLength(1);
  });

  it('paginates', async () => {
    const res = await list(owner.token, '?limit=2&page=3');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ page: 3, totalPages: 3 });
  });

  it('rejects invalid filter values (400)', async () => {
    const res = await list(owner.token, '?severity=extreme&tool=nmap');
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['severity', 'tool']);
  });

  it('hides findings of other users (404)', async () => {
    expect((await list(other.token)).status).toBe(404);
  });

  describe('PATCH /api/findings/:id', () => {
    it('changes the triage status', async () => {
      const finding = await Finding.findOne({ where: { ruleCode: 'B105' } });
      const res = await request(app).patch(`/api/findings/${finding.id}`).set(bearer(owner.token)).send({ status: 'false_positive' });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: finding.id, status: 'false_positive' });
      expect(res.body.data.scan).toBeUndefined();

      const filtered = await list(owner.token, '?status=false_positive');
      expect(filtered.body.data).toHaveLength(1);
    });

    it('validates the status', async () => {
      const finding = await Finding.findOne();
      const res = await request(app).patch(`/api/findings/${finding.id}`).set(bearer(owner.token)).send({ status: 'ignored' });
      expect(res.status).toBe(400);
    });

    it('does not let another user change it (404)', async () => {
      const finding = await Finding.findOne();
      const res = await request(app).patch(`/api/findings/${finding.id}`).set(bearer(other.token)).send({ status: 'resolved' });
      expect(res.status).toBe(404);
      await finding.reload();
      expect(finding.status).toBe('open');
    });
  });
});
