// Creates the demo vulnerable app zip used by the critical-flow test.
const { execSync } = require('child_process');
const path = require('path');

module.exports = async () => {
  execSync('node scripts/generate-sample.js', {
    cwd: path.resolve(__dirname, '../backend'),
    stdio: 'inherit',
  });
};
