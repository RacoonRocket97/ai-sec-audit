// Server-side validation rules for /api/auth (see API.md 2.2).
const { body } = require('express-validator');

const email = () =>
  body('email')
    .exists({ values: 'falsy' }).withMessage('Email is required').bail()
    .isString().withMessage('Email must be text').bail()
    .trim()
    .isLength({ max: 255 }).withMessage('Email must be at most 255 characters')
    .isEmail().withMessage('Email must be valid')
    .customSanitizer((v) => v.toLowerCase());

const register = [
  body('name')
    .exists({ values: 'falsy' }).withMessage('Name is required').bail()
    .isString().withMessage('Name must be text').bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  email(),
  body('password')
    .exists({ values: 'falsy' }).withMessage('Password is required').bail()
    .isString().withMessage('Password must be text').bail()
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters').bail()
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter').bail()
    .matches(/\d/).withMessage('Password must contain at least one digit'),
];

const login = [
  email(),
  body('password')
    .exists({ values: 'falsy' }).withMessage('Password is required').bail()
    .isString().withMessage('Password must be text'),
];

module.exports = { register, login };
