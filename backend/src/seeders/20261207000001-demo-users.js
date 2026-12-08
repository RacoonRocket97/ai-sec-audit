'use strict';

// Fake demo accounts (also listed in README "Test accounts").
const bcrypt = require('bcryptjs');
const env = require('../config/env');

const USERS = [
  { id: 1, name: 'Admin', email: 'admin@aisec.local', password: 'Admin123!', role: 'admin', isActive: true },
  { id: 2, name: 'Test User', email: 'user@aisec.local', password: 'User1234!', role: 'user', isActive: true },
  { id: 3, name: 'Disabled User', email: 'demo@aisec.local', password: 'Demo1234!', role: 'user', isActive: false },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const rows = await Promise.all(
      USERS.map(async (u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        password_hash: await bcrypt.hash(u.password, env.bcryptRounds),
        role: u.role,
        is_active: u.isActive,
        created_at: now,
        updated_at: now,
      })),
    );
    await queryInterface.bulkInsert('users', rows);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { id: USERS.map((u) => u.id) });
  },
};
