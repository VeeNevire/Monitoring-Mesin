const express = require('express');
const router = express.Router();
const downtimeController = require('../controllers/downtimeController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createDowntimeSchema,
  resolveDowntimeSchema,
} = require('../validators/downtimeValidator');

router.use(authMiddleware);

router.get('/', downtimeController.getDowntimeList);
router.get('/:id', downtimeController.getDowntimeById);
router.post(
  '/',
  roleMiddleware(['OPERATOR', 'ADMIN', 'SUPERVISOR']),
  validate(createDowntimeSchema),
  downtimeController.createDowntime
);
router.put(
  '/:id/resolve',
  roleMiddleware(['OPERATOR', 'SUPERVISOR', 'ADMIN']),
  validate(resolveDowntimeSchema),
  downtimeController.resolveDowntime
);
router.delete('/:id', roleMiddleware(['ADMIN', 'SUPERVISOR']), downtimeController.deleteDowntime);

module.exports = router;
