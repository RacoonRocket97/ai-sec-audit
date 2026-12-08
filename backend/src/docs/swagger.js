// Loads the OpenAPI document and serves Swagger UI at /api/docs (raw spec at /api/docs.json).
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

const spec = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));

function mountDocs(app) {
  app.get('/api/docs.json', (req, res) => res.json(spec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'AISec Audit API' }));
}

module.exports = { mountDocs, spec };
