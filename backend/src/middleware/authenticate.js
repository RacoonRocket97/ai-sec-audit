// Protects private routes: requires "Authorization: Bearer <token>",
// verifies the JWT and loads the (still active) user into req.user.
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized('Authentication required');

  let payload;
  try {
    payload = authService.verifyToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  // Re-check the DB so a deleted or deactivated user is blocked immediately.
  const user = await authService.getActiveUserById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account is not available');

  req.user = user;
  next();
});
