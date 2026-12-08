// Scan API. The background runner is mocked: these tests check upload validation,
// ownership and status codes, not the scanners themselves.
jest.mock('../../src/services/scanner/scan.runner', () => ({ enqueue: jest.fn() }));

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const createApp = require('../../src/app');
const scanRunner = require('../../src/services/scanner/scan.runner');
const { Project, Scan } = require('../../src/models');
const { resetDb, closeDb } = require('../helpers/db');
const { createUser, bearer } = require('../helpers/auth');
const { makeZip, TMP } = require('../helpers/zips');

const app = createApp();

describe('Scans API', () => {
  let owner;
  let other;
  let project;

  beforeEach(async () => {
    await resetDb();
    owner = await createUser();
    other = await createUser();
    project = await Project.create({ userId: owner.user.id, name: 'Scan target' });
    scanRunner.enqueue.mockClear();
  });
  afterAll(closeDb);

  const upload = (token, projectId, filePath, field = 'archive') =>
    request(app).post(`/api/projects/${projectId}/scans`).set(bearer(token)).attach(field, filePath);

  it('accepts a zip (202), creates a queued scan and starts the runner', async () => {
    const res = await upload(owner.token, project.id, makeZip({ 'app.py': 'print(1)' }));
    expect(res.status).toBe(202);
    expect(res.body.data).toMatchObject({ projectId: project.id, status: 'queued' });
    expect(scanRunner.enqueue).toHaveBeenCalledWith(res.body.data.id, expect.any(String));
    const storedPath = scanRunner.enqueue.mock.calls[0][1];
    expect(path.basename(storedPath)).toMatch(/^[0-9a-f-]{36}\.zip$/); // random server-side name
    fs.rmSync(storedPath, { force: true });
  });

  it('rejects a request without a file (400)', async () => {
    const res = await request(app).post(`/api/projects/${project.id}/scans`).set(bearer(owner.token));
    expect(res.status).toBe(400);
  });

  it('rejects a non-zip extension (415)', async () => {
    const txt = path.join(TMP, 'notes.txt');
    fs.writeFileSync(txt, 'hello');
    const res = await upload(owner.token, project.id, txt);
    expect(res.status).toBe(415);
  });

  it('rejects a fake .zip without the ZIP signature (415)', async () => {
    const fake = path.join(TMP, 'fake-upload.zip');
    fs.writeFileSync(fake, 'MZ this is an exe');
    const res = await upload(owner.token, project.id, fake);
    expect(res.status).toBe(415);
    expect(res.body.error.message).toMatch(/not a valid ZIP/);
  });

  it('returns 404 when uploading to another user\'s project', async () => {
    const res = await upload(other.token, project.id, makeZip({ 'a.py': 'x' }));
    expect(res.status).toBe(404);
    expect(scanRunner.enqueue).not.toHaveBeenCalled();
  });

  it('allows only one active scan per project (409)', async () => {
    await Scan.create({ projectId: project.id, status: 'running', originalFilename: 'a.zip', fileSize: 1 });
    const res = await upload(owner.token, project.id, makeZip({ 'a.py': 'x' }));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SCAN_IN_PROGRESS');
  });

  it('lists, reads and deletes scans of my project', async () => {
    const done = await Scan.create({ projectId: project.id, status: 'completed', originalFilename: 'a.zip', fileSize: 1, totalFindings: 3 });
    await Scan.create({ projectId: project.id, status: 'failed', originalFilename: 'b.zip', fileSize: 1 });

    const list = await request(app).get(`/api/projects/${project.id}/scans?status=completed`).set(bearer(owner.token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.total).toBe(1);

    const one = await request(app).get(`/api/scans/${done.id}`).set(bearer(owner.token));
    expect(one.status).toBe(200);
    expect(one.body.data.project).toEqual({ id: project.id, name: 'Scan target' });

    const foreign = await request(app).get(`/api/scans/${done.id}`).set(bearer(other.token));
    expect(foreign.status).toBe(404);

    const del = await request(app).delete(`/api/scans/${done.id}`).set(bearer(owner.token));
    expect(del.status).toBe(204);
  });

  it('does not delete a running scan (409)', async () => {
    const running = await Scan.create({ projectId: project.id, status: 'running', originalFilename: 'a.zip', fileSize: 1 });
    const res = await request(app).delete(`/api/scans/${running.id}`).set(bearer(owner.token));
    expect(res.status).toBe(409);
  });

  it('validates the status filter', async () => {
    const res = await request(app).get(`/api/projects/${project.id}/scans?status=hacked`).set(bearer(owner.token));
    expect(res.status).toBe(400);
  });
});
