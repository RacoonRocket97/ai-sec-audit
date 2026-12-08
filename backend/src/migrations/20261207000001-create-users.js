'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'users',
      {
        id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true, allowNull: false },
        name: { type: Sequelize.STRING(100), allowNull: false },
        email: { type: Sequelize.STRING(255), allowNull: false },
        password_hash: { type: Sequelize.STRING(255), allowNull: false },
        role: { type: Sequelize.ENUM('user', 'admin'), allowNull: false, defaultValue: 'user' },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      },
      { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('users', ['email'], { unique: true, name: 'uq_users_email' });
    await queryInterface.addIndex('users', ['role'], { name: 'idx_users_role' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
