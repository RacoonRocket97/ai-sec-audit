// Jest automatically sets NODE_ENV=test, so config/env.js picks DB_NAME_TEST.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  globalSetup: '<rootDir>/tests/helpers/globalSetup.js',
  clearMocks: true,
};
