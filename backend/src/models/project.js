module.exports = (sequelize, DataTypes) => {
  const Project = sequelize.define(
    'Project',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(100), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'projects' },
  );

  Project.associate = (models) => {
    Project.belongsTo(models.User, { foreignKey: 'userId', as: 'owner' });
    Project.hasMany(models.Scan, { foreignKey: 'projectId', as: 'scans', onDelete: 'CASCADE' });
  };

  return Project;
};
