// Business logic for registration, login and JWT handling.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');

function signToken(user) {
  // sub = user id; role is included for the frontend, but the backend always re-reads the user from DB
  return jwt.sign({ sub: String(user.id), role: user.role }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
    algorithm: 'HS256',
  });
}

function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });
}

async function register({ name, email, password }) {
  const existing = await User.findOne({ where: { email } });
  if (existing) throw ApiError.conflict('This email is already registered');

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  // role is always 'user' on registration; only an admin can promote someone
  const user = await User.create({ name, email, passwordHash, role: 'user' });
  return { user, token: signToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ where: { email } });
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;

  // same message for "no such user" and "wrong password" -> attackers cannot discover emails
  if (!passwordOk) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('Your account has been disabled', 'ACCOUNT_DISABLED');

  return { user, token: signToken(user) };
}

// Used by the authenticate middleware on every private request.
async function getActiveUserById(id) {
  const user = await User.findByPk(id);
  if (!user || !user.isActive) return null;
  return user;
}

module.exports = { register, login, signToken, verifyToken, getActiveUserById };
