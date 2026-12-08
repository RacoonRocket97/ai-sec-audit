// Role guard. Use AFTER authenticate, e.g. router.use(authenticate, requireRole('admin')).
const ApiError = require('../utils/ApiError');

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden());
  }
  return next();
};

module.exports = requireRole;
