const request = require('supertest');
const createApp = require('../../src/app');
const { User } = require('../../src/models');
const { resetDb, closeDb } = require('../helpers/db');
const { createUser, bearer } = require('../helpers/auth');

const app = createApp();
const valid = { name: 'Aigerim', email: 'Aigerim@Example.com', password: 'secret123' };

describe('Auth API', () => {
  beforeEach(resetDb);
  afterAll(closeDb);

  describe('POST /api/auth/register', () => {
    it('creates a user, returns a token and never returns the password hash', async () => {
      const res = await request(app).post('/api/auth/register').send(valid);
      expect(res.status).toBe(201);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({ email: 'aigerim@example.com', role: 'user' });
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const stored = await User.findOne({ where: { email: 'aigerim@example.com' } });
      expect(stored.passwordHash).not.toBe(valid.password); // hashed
      expect(stored.passwordHash.startsWith('$2')).toBe(true); // bcrypt format
    });

    it('ignores a role sent by the client', async () => {
      const res = await request(app).post('/api/auth/register').send({ ...valid, role: 'admin' });
      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('user');
    });

    it('rejects a duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send(valid);
      const res = await request(app).post('/api/auth/register').send({ ...valid, email: 'aigerim@example.com' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('returns field errors for invalid data', async () => {
      const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      const fields = res.body.error.details.map((d) => d.field).sort();
      expect(fields).toEqual(['email', 'name', 'password']);
    });

    it('requires a digit in the password', async () => {
      const res = await request(app).post('/api/auth/register').send({ ...valid, password: 'onlyletters' });
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe('password');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with correct credentials (email is case-insensitive)', async () => {
      const { user, password } = await createUser();
      const res = await request(app).post('/api/auth/login').send({ email: user.email.toUpperCase(), password });
      expect(res.status).toBe(200);
      expect(res.body.data.user.id).toBe(user.id);
      expect(res.body.data.token).toEqual(expect.any(String));
    });

    it('returns the same 401 for wrong password and unknown email', async () => {
      const { user } = await createUser();
      const wrong = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Wrong1234' });
      const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@test.local', password: 'Wrong1234' });
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body.error.message).toBe(unknown.body.error.message);
    });

    it('blocks disabled accounts with 403 ACCOUNT_DISABLED', async () => {
      const { user, password } = await createUser({ isActive: false });
      const res = await request(app).post('/api/auth/login').send({ email: user.email, password });
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
    });
  });

  describe('protected endpoints', () => {
    it('GET /me returns 401 without a token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('GET /me returns 401 with an invalid token', async () => {
      const res = await request(app).get('/api/auth/me').set(bearer('not.a.token'));
      expect(res.status).toBe(401);
    });

    it('GET /me returns the current user with a valid token', async () => {
      const { user, token } = await createUser();
      const res = await request(app).get('/api/auth/me').set(bearer(token));
      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(user.email);
    });

    it('rejects a valid token after the account was deactivated', async () => {
      const { user, token } = await createUser();
      await user.update({ isActive: false });
      const res = await request(app).get('/api/auth/me').set(bearer(token));
      expect(res.status).toBe(401);
    });

    it('POST /logout returns 204 for a logged-in user', async () => {
      const { token } = await createUser();
      const res = await request(app).post('/api/auth/logout').set(bearer(token));
      expect(res.status).toBe(204);
    });
  });
});
