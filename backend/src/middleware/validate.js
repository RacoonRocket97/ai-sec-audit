// Runs an array of express-validator rules, then turns any failures into
// 400 VALIDATION_ERROR with details: [{ field, message }].
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const details = result
      .array({ onlyFirstError: true })
      .map((e) => ({ field: e.path, message: e.msg }));
    return next(ApiError.validation(details));
  },
];

module.exports = validate;
