const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get(
  '/',
  roleMiddleware(['ADMIN', 'MANAGER', 'SUPERVISOR', 'OPERATOR']),
  dashboardController.getDashboard
);

module.exports = router;
