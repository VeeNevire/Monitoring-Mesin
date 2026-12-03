const bcrypt = require('bcryptjs');
const { prisma } = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const { logActivity } = require('../services/activityLogService');
const { getUserNotifications, markAsRead } = require('../services/notificationService');
const { getActivityLogs } = require('../services/activityLogService');

// --- Users ---
const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        full_name: true,
        role: true,
        is_active: true,
        created_at: true,
      },
      orderBy: { created_at: 'desc' },
    });
    return successResponse(res, 'Users retrieved successfully', users);
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

const createUser = async (req, res) => {
  try {
    const { username, email, password, full_name, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        full_name,
        role: role || 'OPERATOR',
      },
      select: {
        id: true,
        username: true,
        email: true,
        full_name: true,
        role: true,
        is_active: true,
        created_at: true,
      },
    });

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      module: 'USER',
      details: { created_user: username, role: user.role },
      ipAddress: req.ip,
    });

    return successResponse(res, 'User created successfully', user, 201);
  } catch (error) {
    return errorResponse(res, error.message, null, 400);
  }
};

// --- Products ---
const getProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { sku: 'asc' },
    });
    return successResponse(res, 'Products retrieved successfully', products);
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

const createProduct = async (req, res) => {
  try {
    const { sku, name, cycle_time, description } = req.body;
    const product = await prisma.product.create({
      data: {
        sku,
        name,
        cycle_time: Number(cycle_time),
        description,
      },
    });
    return successResponse(res, 'Product created successfully', product, 201);
  } catch (error) {
    return errorResponse(res, error.message, null, 400);
  }
};

// --- Shifts ---
const getShifts = async (req, res) => {
  try {
    const shifts = await prisma.shift.findMany({
      orderBy: { start_time: 'asc' },
    });
    return successResponse(res, 'Shifts retrieved successfully', shifts);
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

const createShift = async (req, res) => {
  try {
    const { name, start_time, end_time, planned_duration_minutes } = req.body;
    const shift = await prisma.shift.create({
      data: {
        name,
        start_time,
        end_time,
        planned_duration_minutes: planned_duration_minutes ? Number(planned_duration_minutes) : 480,
      },
    });
    return successResponse(res, 'Shift created successfully', shift, 201);
  } catch (error) {
    return errorResponse(res, error.message, null, 400);
  }
};

// --- Downtime Reasons ---
const getDowntimeReasons = async (req, res) => {
  try {
    const reasons = await prisma.downtimeReason.findMany({
      orderBy: { code: 'asc' },
    });
    return successResponse(res, 'Downtime reasons retrieved successfully', reasons);
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

const createDowntimeReason = async (req, res) => {
  try {
    const { code, category, description } = req.body;
    const reason = await prisma.downtimeReason.create({
      data: { code, category, description },
    });
    return successResponse(res, 'Downtime reason created successfully', reason, 201);
  } catch (error) {
    return errorResponse(res, error.message, null, 400);
  }
};

// --- Notifications ---
const getNotifications = async (req, res) => {
  try {
    const { isRead, limit, page } = req.query;
    const isReadBool = isRead !== undefined ? isRead === 'true' : undefined;
    const result = await getUserNotifications(req.user.id, {
      isRead: isReadBool,
      limit: limit ? Number(limit) : 20,
      page: page ? Number(page) : 1,
    });
    return successResponse(res, 'Notifications retrieved successfully', result.notifications, 200, {
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await markAsRead(id);
    return successResponse(res, 'Notification marked as read', updated);
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

// --- Activity Logs ---
const getLogs = async (req, res) => {
  try {
    const { userId, module, page, limit } = req.query;
    const result = await getActivityLogs({ userId, module, page, limit });
    return successResponse(res, 'Activity logs retrieved successfully', result.logs, 200, {
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    return errorResponse(res, error.message, null, 500);
  }
};

module.exports = {
  getUsers,
  createUser,
  getProducts,
  createProduct,
  getShifts,
  createShift,
  getDowntimeReasons,
  createDowntimeReason,
  getNotifications,
  markNotificationRead,
  getLogs,
};
