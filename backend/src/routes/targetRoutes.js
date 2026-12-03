const express = require('express');
const router = express.Router();
const targetController = require('../controllers/targetController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createTargetSchema, updateTargetSchema } = require('../validators/targetValidator');

router.use(authMiddleware);

router.get('/', targetController.getTargets);
router.post(
  '/',
  roleMiddleware(['ADMIN', 'SUPERVISOR']),
  validate(createTargetSchema),
  targetController.createTarget
);
router.put(
  '/:id',
  roleMiddleware(['ADMIN', 'SUPERVISOR']),
  validate(updateTargetSchema),
  targetController.updateTarget
);
router.delete('/:id', roleMiddleware(['ADMIN', 'SUPERVISOR']), targetController.deleteTarget);

module.exports = router;
