// Creates the Sequelize connection (database access layer).
// Models and their associations are registered here in Stage 2.
const { Sequelize } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const db = { sequelize, Sequelize };

module.exports = db;
