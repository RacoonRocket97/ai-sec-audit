// Role guard tested on a tiny Express app (no database needed).
const express = require('express');
const request = require('supertest');
const requireRole = require('../../src/middleware/requireRole');
const errorHandler = require('../../src/middleware/errorHandler');

function appWithUser(user) {
  const app = express();
  app.use((req, res, next) => {
    req.user = user;
    next();
  });
  app.get('/admin-only', requireRole('admin'), (req, res) => res.json({ data: 'secret' }));
  app.use(errorHandler);
  return app;
}

describe('requireRole middleware', () => {
  it('allows an admin', async () => {
    const res = await request(appWithUser({ role: 'admin' })).get('/admin-only');
    expect(res.status).toBe(200);
  });

  it('blocks a normal user with 403 FORBIDDEN', async () => {
    const res = await request(appWithUser({ role: 'user' })).get('/admin-only');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('blocks a request without a user', async () => {
    const res = await request(appWithUser(undefined)).get('/admin-only');
    expect(res.status).toBe(403);
  });
});
