// Creates users directly in the test DB and returns a valid token for them.
const bcrypt = require('bcryptjs');
const { User } = require('../../src/models');
const authService = require('../../src/services/auth.service');

let counter = 0;

async function createUser({ role = 'user', isActive = true, password = 'Password1' } = {}) {
  counter += 1;
  const user = await User.create({
    name: `${role} ${counter}`,
    email: `${role}${counter}@test.local`,
    passwordHash: await bcrypt.hash(password, 4), // low cost = fast tests
    role,
    isActive,
  });
  return { user, token: authService.signToken(user), password };
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { createUser, bearer };
