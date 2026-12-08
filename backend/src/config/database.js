// Database settings per environment.
// Used by models/index.js (the app) and, from Stage 2, by sequelize-cli (migrations/seeds).
const env = require('./env');

const base = {
  username: env.db.user,
  password: env.db.password,
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  logging: false,
  define: {
    underscored: true, // JS camelCase  <->  DB snake_case
    timestamps: true,
  },
};

module.exports = {
  development: { ...base, database: env.db.name },
  test: { ...base, database: env.db.testName },
  production: { ...base, database: env.db.name },
};
