const { Router } = require('express');
const scanController = require('../controllers/scan.controller');
const scanValidators = require('../validators/scan.validators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const upload = require('../middleware/upload');

// /api/projects/:projectId/scans  (mergeParams gives access to :projectId)
const projectScansRouter = Router({ mergeParams: true });
projectScansRouter.use(authenticate);
projectScansRouter.post('/', validate(scanValidators.create), upload, scanController.create);
projectScansRouter.get('/', validate(scanValidators.listForProject), scanController.listForProject);

// /api/scans/:id
const scansRouter = Router();
scansRouter.use(authenticate);
scansRouter.get('/:id', validate(scanValidators.getOne), scanController.getOne);
scansRouter.delete('/:id', validate(scanValidators.remove), scanController.remove);

module.exports = { projectScansRouter, scansRouter };
