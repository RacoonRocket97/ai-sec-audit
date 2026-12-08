const { ROLES } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
        // always store emails trimmed + lowercase so "A@x.com" and "a@x.com" are the same user
        set(value) {
          this.setDataValue('email', String(value).trim().toLowerCase());
        },
      },
      passwordHash: { type: DataTypes.STRING(255), allowNull: false },
      role: { type: DataTypes.ENUM(...ROLES), allowNull: false, defaultValue: 'user' },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'users' },
  );

  User.associate = (models) => {
    User.hasMany(models.Project, { foreignKey: 'userId', as: 'projects', onDelete: 'CASCADE' });
  };

  // Never send the password hash to the client.
  User.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    delete values.passwordHash;
    return values;
  };

  return User;
};
