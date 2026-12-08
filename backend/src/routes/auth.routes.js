const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const authValidators = require('../validators/auth.validators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const authRateLimit = require('../middleware/authRateLimit');

const router = Router();

router.post('/register', authRateLimit, validate(authValidators.register), authController.register);
router.post('/login', authRateLimit, validate(authValidators.login), authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

module.exports = router;
