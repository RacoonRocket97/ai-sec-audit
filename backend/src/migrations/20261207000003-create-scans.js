'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const counter = () => ({ type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 });

    await queryInterface.createTable(
      'scans',
      {
        id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true, allowNull: false },
        project_id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          references: { model: 'projects', key: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        },
        status: {
          type: Sequelize.ENUM('queued', 'running', 'completed', 'failed'),
          allowNull: false,
          defaultValue: 'queued',
        },
        original_filename: { type: Sequelize.STRING(255), allowNull: false },
        file_size: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        total_findings: counter(),
        critical_count: counter(),
        high_count: counter(),
        medium_count: counter(),
        low_count: counter(),
        info_count: counter(),
        error_message: { type: Sequelize.TEXT, allowNull: true },
        started_at: { type: Sequelize.DATE, allowNull: true },
        finished_at: { type: Sequelize.DATE, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      },
      { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('scans', ['project_id', 'created_at'], { name: 'idx_scans_project_created' });
    await queryInterface.addIndex('scans', ['status'], { name: 'idx_scans_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('scans');
  },
};
