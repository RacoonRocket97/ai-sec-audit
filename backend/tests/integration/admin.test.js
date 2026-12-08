const request = require('supertest');
const createApp = require('../../src/app');
const { User, Project, Scan, Finding } = require('../../src/models');
const { resetDb, closeDb } = require('../helpers/db');
const { createUser, bearer } = require('../helpers/auth');

const app = createApp();

describe('Admin API', () => {
  let admin;
  let user;

  beforeEach(async () => {
    await resetDb();
    admin = await createUser({ role: 'admin' });
    user = await createUser();
    const project = await Project.create({ userId: user.user.id, name: 'User project' });
    const scan = await Scan.create({ projectId: project.id, status: 'completed', originalFilename: 'a.zip', fileSize: 1, totalFindings: 2 });
    await Finding.bulkCreate([
      { scanId: scan.id, tool: 'gitleaks', ruleCode: 'x', title: 't', severity: 'critical', filePath: 'a' },
      { scanId: scan.id, tool: 'bandit', ruleCode: 'y', title: 't', severity: 'low', filePath: 'b' },
    ]);
  });
  afterAll(closeDb);

  describe('access control', () => {
    it('returns 401 without a token', async () => {
      expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    });

    it.each([
      ['get', '/api/admin/stats'],
      ['get', '/api/admin/users'],
      ['get', '/api/admin/scans'],
      ['delete', '/api/admin/users/1'],
    ])('returns 403 for a normal user: %s %s', async (method, url) => {
      const res = await request(app)[method](url).set(bearer(user.token));
      expect(res.status).toBe(403);
    });
  });

  it('returns system statistics', async () => {
    const res = await request(app).get('/api/admin/stats').set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      users: 2, activeUsers: 2, projects: 1, scans: 1,
      scansByStatus: { queued: 0, running: 0, completed: 1, failed: 0 },
      findingsBySeverity: { critical: 1, high: 0, medium: 0, low: 1, info: 0 },
    });
  });

  it('lists users with search, role filter and project count', async () => {
    const all = await request(app).get('/api/admin/users').set(bearer(admin.token));
    expect(all.body.meta.total).toBe(2);
    expect(all.body.data.every((u) => u.passwordHash === undefined)).toBe(true);

    const admins = await request(app).get('/api/admin/users?role=admin').set(bearer(admin.token));
    expect(admins.body.data).toHaveLength(1);

    const found = await request(app).get(`/api/admin/users?search=${user.user.email}`).set(bearer(admin.token));
    expect(found.body.data).toHaveLength(1);
    expect(found.body.data[0].projectCount).toBe(1);
  });

  it('changes role and active status of another user', async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${user.user.id}`)
      .set(bearer(admin.token))
      .send({ role: 'admin', isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ role: 'admin', isActive: false });
  });

  it('a deactivated user can no longer log in', async () => {
    await request(app).patch(`/api/admin/users/${user.user.id}`).set(bearer(admin.token)).send({ isActive: false });
    const login = await request(app).post('/api/auth/login').send({ email: user.user.email, password: user.password });
    expect(login.status).toBe(403);
    // and the old token stops working immediately
    expect((await request(app).get('/api/projects').set(bearer(user.token))).status).toBe(401);
  });

  it('validates the update body', async () => {
    const empty = await request(app).patch(`/api/admin/users/${user.user.id}`).set(bearer(admin.token)).send({});
    expect(empty.status).toBe(400);
    const bad = await request(app).patch(`/api/admin/users/${user.user.id}`).set(bearer(admin.token)).send({ role: 'root', isActive: 'yes' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.map((d) => d.field).sort()).toEqual(['isActive', 'role']);
  });

  it('prevents an admin from changing or deleting their own account (409)', async () => {
    const demote = await request(app).patch(`/api/admin/users/${admin.user.id}`).set(bearer(admin.token)).send({ role: 'user' });
    const del = await request(app).delete(`/api/admin/users/${admin.user.id}`).set(bearer(admin.token));
    expect(demote.status).toBe(409);
    expect(del.status).toBe(409);
  });

  it('deletes a user with all their data', async () => {
    const res = await request(app).delete(`/api/admin/users/${user.user.id}`).set(bearer(admin.token));
    expect(res.status).toBe(204);
    expect(await User.findByPk(user.user.id)).toBeNull();
    expect(await Project.count()).toBe(0);
    expect(await Finding.count()).toBe(0);
  });

  it('returns 404 for an unknown user', async () => {
    const res = await request(app).delete('/api/admin/users/99999').set(bearer(admin.token));
    expect(res.status).toBe(404);
  });

  it('lists all scans with project and owner', async () => {
    const res = await request(app).get('/api/admin/scans?status=completed').set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.data[0]).toMatchObject({
      status: 'completed',
      project: { name: 'User project' },
      owner: { email: user.user.email },
    });
  });
});
