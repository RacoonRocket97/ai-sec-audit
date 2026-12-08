const { sequelize } = require('../models');

// Returns 'up' if the database answers, otherwise 'down'.
async function checkDatabase() {
  try {
    await sequelize.authenticate();
    return 'up';
  } catch {
    return 'down';
  }
}

module.exports = { checkDatabase };
