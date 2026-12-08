const { SCAN_STATUSES } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  // a NEW object per column: Sequelize mutates attribute definitions, so they must not be shared
  const counter = () => ({ type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 });

  const Scan = sequelize.define(
    'Scan',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      status: { type: DataTypes.ENUM(...SCAN_STATUSES), allowNull: false, defaultValue: 'queued' },
      originalFilename: { type: DataTypes.STRING(255), allowNull: false },
      fileSize: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // summary counters, written once when the scan finishes
      totalFindings: counter(),
      criticalCount: counter(),
      highCount: counter(),
      mediumCount: counter(),
      lowCount: counter(),
      infoCount: counter(),
      errorMessage: { type: DataTypes.TEXT, allowNull: true },
      startedAt: { type: DataTypes.DATE, allowNull: true },
      finishedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'scans' },
  );

  Scan.associate = (models) => {
    Scan.belongsTo(models.Project, { foreignKey: 'projectId', as: 'project' });
    Scan.hasMany(models.Finding, { foreignKey: 'scanId', as: 'findings', onDelete: 'CASCADE' });
  };

  return Scan;
};
