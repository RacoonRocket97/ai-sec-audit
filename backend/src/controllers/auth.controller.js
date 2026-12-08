const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

// POST /api/auth/register -> 201 { data: { user, token } }
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const result = await authService.register({ name, email, password });
  res.status(201).json({ data: result });
});

// POST /api/auth/login -> 200 { data: { user, token } }
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  res.json({ data: result });
});

// POST /api/auth/logout -> 204
// JWT is stateless: the client deletes its token (see DECISIONS D4).
const logout = (req, res) => {
  res.status(204).end();
};

// GET /api/auth/me -> 200 { data: user }
const me = (req, res) => {
  res.json({ data: req.user });
};

module.exports = { register, login, logout, me };
