const express = require('express');
const router = express.Router();
const masterController = require('../controllers/masterController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { registerUserSchema } = require('../validators/authValidator');

// Users (Admin only)
router.get('/users', authMiddleware, roleMiddleware(['ADMIN']), masterController.getUsers);
router.post('/users', authMiddleware, roleMiddleware(['ADMIN']), validate(registerUserSchema), masterController.createUser);

// Products
router.get('/products', authMiddleware, masterController.getProducts);
router.post('/products', authMiddleware, roleMiddleware(['ADMIN']), masterController.createProduct);

// Shifts
router.get('/shifts', authMiddleware, masterController.getShifts);
router.post('/shifts', authMiddleware, roleMiddleware(['ADMIN']), masterController.createShift);

// Downtime Reasons
router.get('/downtime-reasons', authMiddleware, masterController.getDowntimeReasons);
router.post('/downtime-reasons', authMiddleware, roleMiddleware(['ADMIN']), masterController.createDowntimeReason);

// Notifications
router.get('/notifications', authMiddleware, masterController.getNotifications);
router.put('/notifications/:id/read', authMiddleware, masterController.markNotificationRead);

// Activity Logs (Admin and Supervisor)
router.get('/activity-logs', authMiddleware, roleMiddleware(['ADMIN', 'SUPERVISOR']), masterController.getLogs);

module.exports = router;
