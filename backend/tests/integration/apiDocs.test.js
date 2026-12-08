// Checks that the OpenAPI document and the real API agree:
// every documented path + method must exist (no "Route ... not found").
const request = require('supertest');
const createApp = require('../../src/app');
const { spec } = require('../../src/docs/swagger');
const { closeDb } = require('../helpers/db');

const app = createApp();
afterAll(closeDb);

describe('API documentation', () => {
  it('serves the OpenAPI spec and Swagger UI', async () => {
    const json = await request(app).get('/api/docs.json');
    expect(json.status).toBe(200);
    expect(json.body.openapi).toMatch(/^3\./);

    const ui = await request(app).get('/api/docs/');
    expect(ui.status).toBe(200);
    expect(ui.text).toContain('swagger-ui');
  });

  const operations = Object.entries(spec.paths).flatMap(([p, item]) =>
    ['get', 'post', 'put', 'patch', 'delete'].filter((m) => item[m]).map((m) => [m.toUpperCase(), p]));

  it('documents all 21 operations', () => {
    expect(operations).toHaveLength(21);
  });

  it.each(operations)('%s %s exists in the API', async (method, docPath) => {
    const url = `/api${docPath.replace(/\{[^}]+\}/g, '1')}`;
    const res = await request(app)[method.toLowerCase()](url).send({});
    const routeMissing = res.status === 404 && /^Route /.test(res.body.error?.message || '');
    expect(routeMissing).toBe(false);
  });
});
