// Helpers for tests that use the test database.
const { sequelize } = require('../../src/models');

const TABLES = ['findings', 'scans', 'projects', 'users'];

// Empties all tables so every test file starts clean.
async function resetDb() {
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const table of TABLES) {
    await sequelize.query(`TRUNCATE TABLE ${table}`);
  }
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
}

async function closeDb() {
  await sequelize.close();
}

module.exports = { resetDb, closeDb };
