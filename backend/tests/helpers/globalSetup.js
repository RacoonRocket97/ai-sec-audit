// Runs once before all tests: rebuilds the schema in the TEST database (aisec_test).
// Requires MySQL to be running (docker compose up -d).
const { execSync } = require('child_process');
const path = require('path');

module.exports = async () => {
  const cwd = path.resolve(__dirname, '../..');
  const opts = { cwd, stdio: 'pipe', env: { ...process.env, NODE_ENV: 'test' } };
  execSync('npx sequelize-cli db:migrate:undo:all --env test', opts);
  execSync('npx sequelize-cli db:migrate --env test', opts);
};
