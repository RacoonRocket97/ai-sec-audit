'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'findings',
      {
        id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true, allowNull: false },
        scan_id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          references: { model: 'scans', key: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        },
        tool: { type: Sequelize.ENUM('semgrep', 'gitleaks', 'bandit'), allowNull: false },
        rule_code: { type: Sequelize.STRING(150), allowNull: false },
        title: { type: Sequelize.STRING(255), allowNull: false },
        severity: { type: Sequelize.ENUM('critical', 'high', 'medium', 'low', 'info'), allowNull: false },
        category: {
          type: Sequelize.ENUM(
            'secrets',
            'prompt_injection',
            'unsafe_code_exec',
            'unsafe_deserialization',
            'supply_chain',
            'insecure_config',
            'other',
          ),
          allowNull: false,
          defaultValue: 'other',
        },
        file_path: { type: Sequelize.STRING(500), allowNull: false },
        line: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        snippet: { type: Sequelize.TEXT, allowNull: true },
        recommendation: { type: Sequelize.TEXT, allowNull: true },
        status: {
          type: Sequelize.ENUM('open', 'resolved', 'false_positive'),
          allowNull: false,
          defaultValue: 'open',
        },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      },
      { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('findings', ['scan_id', 'severity'], { name: 'idx_findings_scan_severity' });
    await queryInterface.addIndex('findings', ['scan_id', 'tool'], { name: 'idx_findings_scan_tool' });
    await queryInterface.addIndex('findings', ['scan_id', 'status'], { name: 'idx_findings_scan_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('findings');
  },
};
