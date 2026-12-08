const { Router } = require('express');
const projectController = require('../controllers/project.controller');
const projectValidators = require('../validators/project.validators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');

const router = Router();

router.use(authenticate); // every project endpoint requires login

router.get('/', validate(projectValidators.list), projectController.list);
router.post('/', validate(projectValidators.create), projectController.create);
router.get('/:id', validate(projectValidators.getOne), projectController.getOne);
router.put('/:id', validate(projectValidators.update), projectController.update);
router.delete('/:id', validate(projectValidators.remove), projectController.remove);

module.exports = router;
