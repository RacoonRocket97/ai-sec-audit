const request = require('supertest');
const createApp = require('../../src/app');
const { Project, Scan, Finding } = require('../../src/models');
const { resetDb, closeDb } = require('../helpers/db');
const { createUser, bearer } = require('../helpers/auth');

const app = createApp();

describe('Projects API', () => {
  let owner;
  let other;

  beforeEach(async () => {
    await resetDb();
    owner = await createUser();
    other = await createUser();
  });
  afterAll(closeDb);

  const create = (token, body) => request(app).post('/api/projects').set(bearer(token)).send(body);

  it('requires authentication', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });

  describe('create', () => {
    it('creates a project (201) with empty scan summary', async () => {
      const res = await create(owner.token, { name: '  Chatbot  ', description: 'LLM bot' });
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({
        name: 'Chatbot', description: 'LLM bot', userId: owner.user.id, scanCount: 0, lastScan: null,
      });
    });

    it('validates name length', async () => {
      const res = await create(owner.token, { name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe('name');
    });

    it('rejects a duplicate name for the same user (409) but allows it for another user', async () => {
      await create(owner.token, { name: 'Same' });
      expect((await create(owner.token, { name: 'Same' })).status).toBe(409);
      expect((await create(other.token, { name: 'Same' })).status).toBe(201);
    });
  });

  describe('read', () => {
    beforeEach(async () => {
      for (const name of ['Alpha bot', 'Beta tool', 'Gamma bot']) {
        await create(owner.token, { name });
      }
      await create(other.token, { name: 'Other user project' });
    });

    it('lists only my projects with pagination meta', async () => {
      const res = await request(app).get('/api/projects').set(bearer(owner.token));
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(3);
      expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
    });

    it('searches by name', async () => {
      const res = await request(app).get('/api/projects?search=bot').set(bearer(owner.token));
      expect(res.body.data.map((p) => p.name).sort()).toEqual(['Alpha bot', 'Gamma bot']);
    });

    it('sorts and paginates', async () => {
      const res = await request(app)
        .get('/api/projects?sort=name&order=asc&limit=2&page=2')
        .set(bearer(owner.token));
      expect(res.body.data.map((p) => p.name)).toEqual(['Gamma bot']);
      expect(res.body.meta.totalPages).toBe(2);
    });

    it('rejects invalid query values', async () => {
      const res = await request(app).get('/api/projects?sort=password&limit=999').set(bearer(owner.token));
      expect(res.status).toBe(400);
      expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['limit', 'sort']);
    });

    it('returns 404 for another user\'s project', async () => {
      const foreign = await Project.findOne({ where: { userId: other.user.id } });
      const res = await request(app).get(`/api/projects/${foreign.id}`).set(bearer(owner.token));
      expect(res.status).toBe(404);
    });
  });

  describe('update and delete', () => {
    let project;
    beforeEach(async () => {
      project = (await create(owner.token, { name: 'Original', description: 'x' })).body.data;
    });

    it('updates name and description', async () => {
      const res = await request(app)
        .put(`/api/projects/${project.id}`)
        .set(bearer(owner.token))
        .send({ name: 'Renamed', description: '' });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ name: 'Renamed', description: null });
    });

    it('does not let another user update or delete it', async () => {
      const upd = await request(app).put(`/api/projects/${project.id}`).set(bearer(other.token)).send({ name: 'Hacked' });
      const del = await request(app).delete(`/api/projects/${project.id}`).set(bearer(other.token));
      expect(upd.status).toBe(404);
      expect(del.status).toBe(404);
    });

    it('deletes the project with its scans and findings (204)', async () => {
      const scan = await Scan.create({ projectId: project.id, status: 'completed', originalFilename: 'a.zip', fileSize: 1 });
      await Finding.create({ scanId: scan.id, tool: 'gitleaks', ruleCode: 'x', title: 't', severity: 'critical', filePath: 'a' });

      const res = await request(app).delete(`/api/projects/${project.id}`).set(bearer(owner.token));
      expect(res.status).toBe(204);
      expect(await Project.findByPk(project.id)).toBeNull();
      expect(await Finding.count()).toBe(0);
    });

    it('blocks deletion while a scan is running (409)', async () => {
      await Scan.create({ projectId: project.id, status: 'running', originalFilename: 'a.zip', fileSize: 1 });
      const res = await request(app).delete(`/api/projects/${project.id}`).set(bearer(owner.token));
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SCAN_IN_PROGRESS');
    });

    it('includes the last scan summary', async () => {
      await Scan.create({ projectId: project.id, status: 'completed', originalFilename: 'a.zip', fileSize: 1, totalFindings: 7 });
      const res = await request(app).get(`/api/projects/${project.id}`).set(bearer(owner.token));
      expect(res.body.data.scanCount).toBe(1);
      expect(res.body.data.lastScan).toMatchObject({ status: 'completed', totalFindings: 7 });
    });
  });
});
