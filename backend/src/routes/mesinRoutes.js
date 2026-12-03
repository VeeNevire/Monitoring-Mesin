const express = require('express');
const router = express.Router();
const mesinController = require('../controllers/mesinController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createMesinSchema, updateMesinSchema } = require('../validators/mesinValidator');

router.use(authMiddleware);

router.get('/', mesinController.getMesinList);
router.get('/:id', mesinController.getMesinById);
router.post('/', roleMiddleware(['ADMIN']), validate(createMesinSchema), mesinController.createMesin);
router.put('/:id', roleMiddleware(['ADMIN', 'SUPERVISOR']), validate(updateMesinSchema), mesinController.updateMesin);
router.delete('/:id', roleMiddleware(['ADMIN']), mesinController.deleteMesin);

module.exports = router;
