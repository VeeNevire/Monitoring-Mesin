const express = require('express');
const router = express.Router();
const laporanController = require('../controllers/laporanController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// Supervisor, Manager, Admin can view reports
router.get(
  '/production',
  roleMiddleware(['ADMIN', 'MANAGER', 'SUPERVISOR']),
  laporanController.getProductionReport
);
router.get(
  '/downtime',
  roleMiddleware(['ADMIN', 'MANAGER', 'SUPERVISOR']),
  laporanController.getDowntimeReport
);
router.get(
  '/oee',
  roleMiddleware(['ADMIN', 'MANAGER', 'SUPERVISOR']),
  laporanController.getOEEReport
);

module.exports = router;
