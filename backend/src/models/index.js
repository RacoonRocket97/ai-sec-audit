// Database access layer: creates the Sequelize connection, registers all models
// and their associations (User 1-N Project 1-N Scan 1-N Finding).
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const models = {
  User: require('./user')(sequelize, DataTypes),
  Project: require('./project')(sequelize, DataTypes),
  Scan: require('./scan')(sequelize, DataTypes),
  Finding: require('./finding')(sequelize, DataTypes),
};

Object.values(models).forEach((model) => {
  if (model.associate) model.associate(models);
});

module.exports = { sequelize, Sequelize, ...models };
