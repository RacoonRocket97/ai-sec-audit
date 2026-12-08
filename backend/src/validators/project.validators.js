// Validation rules for /api/projects (API.md 2.3).
const { body } = require('express-validator');
const { idParam, listQuery } = require('./common.validators');

const SORT_FIELDS = ['createdAt', 'name', 'updatedAt'];

const projectBody = [
  body('name')
    .exists({ values: 'falsy' }).withMessage('Name is required').bail()
    .isString().withMessage('Name must be text').bail()
    .trim()
    .isLength({ min: 3, max: 100 }).withMessage('Name must be 3-100 characters'),
  body('description')
    .optional({ values: 'null' })
    .isString().withMessage('Description must be text').bail()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
];

module.exports = {
  SORT_FIELDS,
  list: listQuery(SORT_FIELDS),
  getOne: [idParam()],
  create: projectBody,
  update: [idParam(), ...projectBody],
  remove: [idParam()],
};
