const { Router } = require('express');
const findingController = require('../controllers/finding.controller');
const findingValidators = require('../validators/finding.validators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');

// /api/scans/:scanId/findings
const scanFindingsRouter = Router({ mergeParams: true });
scanFindingsRouter.use(authenticate);
scanFindingsRouter.get('/', validate(findingValidators.list), findingController.list);

// /api/findings/:id
const findingsRouter = Router();
findingsRouter.use(authenticate);
findingsRouter.patch('/:id', validate(findingValidators.updateStatus), findingController.updateStatus);

module.exports = { scanFindingsRouter, findingsRouter };
