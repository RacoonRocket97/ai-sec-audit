const { TOOLS, SEVERITIES, CATEGORIES, FINDING_STATUSES } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  const Finding = sequelize.define(
    'Finding',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      scanId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      tool: { type: DataTypes.ENUM(...TOOLS), allowNull: false },
      ruleCode: { type: DataTypes.STRING(150), allowNull: false },
      title: { type: DataTypes.STRING(255), allowNull: false },
      severity: { type: DataTypes.ENUM(...SEVERITIES), allowNull: false },
      category: { type: DataTypes.ENUM(...CATEGORIES), allowNull: false, defaultValue: 'other' },
      filePath: { type: DataTypes.STRING(500), allowNull: false },
      line: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      snippet: { type: DataTypes.TEXT, allowNull: true },
      recommendation: { type: DataTypes.TEXT, allowNull: true },
      status: { type: DataTypes.ENUM(...FINDING_STATUSES), allowNull: false, defaultValue: 'open' },
    },
    { tableName: 'findings' },
  );

  Finding.associate = (models) => {
    Finding.belongsTo(models.Scan, { foreignKey: 'scanId', as: 'scan' });
  };

  return Finding;
};
