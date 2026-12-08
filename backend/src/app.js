// Builds the Express application. Kept separate from server.js
// so tests can import the app without opening a network port.
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { mountDocs } = require('./docs/swagger');

function createApp() {
  const app = express();

  app.use(helmet()); // security headers
  app.use(cors({ origin: env.clientOrigin })); // only our frontend may call the API from a browser
  app.use(express.json({ limit: '100kb' }));
  if (!env.isTest) app.use(morgan('dev')); // request log in the terminal

  mountDocs(app); // Swagger UI at /api/docs
  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler); // must be last

  return app;
}

module.exports = createApp;
