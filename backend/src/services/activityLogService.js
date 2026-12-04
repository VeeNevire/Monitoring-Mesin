const { prisma } = require('../config/database');

/**
 * Log user activity into database
 * @param {Object} params
 * @param {number|null} params.userId
 * @param {string} params.action - e.g. CREATE, UPDATE, DELETE, LOGIN, RESOLVE, VERIFY
 * @param {string} params.module - e.g. AUTH, MESIN, PRODUKSI, DOWNTIME, TARGET, USER
 * @param {any} params.details - string or object
 * @param {string|null} params.ipAddress
 */
const logActivity = async ({ userId = null, action, module, details = null, ipAddress = null }) => {
  try {
    const detailString = details
      ? typeof details === 'string'
        ? details
        : JSON.stringify(details)
      : null;

    return await prisma.activityLog.create({
      data: {
        user_id: userId,
        action,
        module,
        details: detailString,
        ip_address: ipAddress,
      },
    });
  } catch (error) {
    console.error('Failed to write activity log:', error.message);
    return null;
  }
};

const getActivityLogs = async ({ userId, module, page = 1, limit = 20 } = {}) => {
  const where = {};
  if (userId) where.user_id = Number(userId);
  if (module) where.module = module;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            full_name: true,
            role: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
    }),
    prisma.activityLog.count({ where }),
  ]);

  return {
    logs,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

module.exports = {
  logActivity,
  getActivityLogs,
};
