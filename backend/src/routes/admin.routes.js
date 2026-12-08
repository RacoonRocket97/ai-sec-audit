const { Router } = require('express');
const adminController = require('../controllers/admin.controller');
const adminValidators = require('../validators/admin.validators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requireRole = require('../middleware/requireRole');

const router = Router();

// every admin endpoint: logged in (401 otherwise) AND role admin (403 otherwise)
router.use(authenticate, requireRole('admin'));

router.get('/stats', adminController.stats);
router.get('/users', validate(adminValidators.listUsers), adminController.listUsers);
router.patch('/users/:id', validate(adminValidators.updateUser), adminController.updateUser);
router.delete('/users/:id', validate(adminValidators.deleteUser), adminController.deleteUser);
router.get('/scans', validate(adminValidators.listScans), adminController.listScans);

module.exports = router;
