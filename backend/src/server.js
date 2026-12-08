// Entry point: checks the DB connection and starts the HTTP server.
const env = require('./config/env');
const createApp = require('./app');
const { sequelize } = require('./models');
const scanRunner = require('./services/scanner/scan.runner');

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Database connected');
    await scanRunner.recoverStaleScans(); // scans interrupted by a restart -> failed
  } catch (err) {
    console.warn(`Database not reachable (${err.message}). Is "docker compose up -d" running?`);
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });
}

start();
