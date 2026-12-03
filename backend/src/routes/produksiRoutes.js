const express = require('express');
const router = express.Router();
const produksiController = require('../controllers/produksiController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createProduksiSchema,
  updateProduksiSchema,
  verifyProduksiSchema,
} = require('../validators/produksiValidator');

router.use(authMiddleware);

router.get('/', produksiController.getProduksiList);
router.get('/:id', produksiController.getProduksiById);
router.post(
  '/',
  roleMiddleware(['OPERATOR', 'ADMIN', 'SUPERVISOR']),
  validate(createProduksiSchema),
  produksiController.createProduksi
);
router.put(
  '/:id',
  roleMiddleware(['OPERATOR', 'ADMIN', 'SUPERVISOR']),
  validate(updateProduksiSchema),
  produksiController.updateProduksi
);
router.delete('/:id', roleMiddleware(['ADMIN', 'SUPERVISOR', 'OPERATOR']), produksiController.deleteProduksi);
router.post(
  '/:id/verify',
  roleMiddleware(['SUPERVISOR', 'ADMIN']),
  validate(verifyProduksiSchema),
  produksiController.verifyProduksi
);

module.exports = router;
