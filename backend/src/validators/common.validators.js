// Reusable validation rules: numeric id in the URL and list query parameters.
const { param, query } = require('express-validator');
const { MAX_LIMIT } = require('../utils/pagination');

const idParam = (name = 'id') =>
  param(name).isInt({ min: 1 }).withMessage(`${name} must be a positive integer`).toInt();

// ?page&limit&sort&order (+ optional ?search)
const listQuery = (sortFields, { search = true } = {}) => {
  const rules = [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: MAX_LIMIT })
      .withMessage(`limit must be between 1 and ${MAX_LIMIT}`)
      .toInt(),
    query('sort').optional().isIn(sortFields).withMessage(`sort must be one of: ${sortFields.join(', ')}`),
    query('order').optional().isIn(['asc', 'desc']).withMessage('order must be asc or desc'),
  ];
  if (search) {
    rules.push(
      query('search')
        .optional()
        .isString().withMessage('search must be text')
        .trim()
        .isLength({ max: 100 }).withMessage('search must be at most 100 characters'),
    );
  }
  return rules;
};

// ?field=value where value must be one of the allowed enum values
const enumQuery = (field, values) =>
  query(field).optional().isIn(values).withMessage(`${field} must be one of: ${values.join(', ')}`);

module.exports = { idParam, listQuery, enumQuery };
