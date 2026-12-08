// Wraps an async controller so a rejected promise goes to next(err)
// (Express 4 does not catch async errors by itself).
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
