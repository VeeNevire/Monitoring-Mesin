const { prisma } = require('../config/database');

const createNotification = async ({ userId = null, title, message, type = 'INFO' }) => {
  try {
    return await prisma.notification.create({
      data: {
        user_id: userId,
        title,
        message,
        type,
      },
    });
  } catch (error) {
    console.error('Failed to create notification:', error.message);
    return null;
  }
};

const checkAndNotifyTargetAchievement = async (targetId, currentTotalGood) => {
  if (!targetId) return;

  try {
    const target = await prisma.targetProduksi.findUnique({
      where: { id: targetId },
      include: {
        mesin: true,
        product: true,
        shift: true,
      },
    });

    if (!target) return;

    if (currentTotalGood >= target.target_quantity) {
      await createNotification({
        userId: target.created_by,
        title: 'Target Produksi Tercapai! 🎯',
        message: `Target produksi untuk Mesin ${target.mesin.name} - Produk ${target.product.name} pada Shift ${target.shift.name} telah tercapai (${currentTotalGood}/${target.target_quantity} pcs).`,
        type: 'TARGET_ACHIEVED',
      });
    }
  } catch (error) {
    console.error('Error checking target achievement:', error.message);
  }
};

const getUserNotifications = async (userId, { isRead = undefined, limit = 20, page = 1 } = {}) => {
  const where = {
    OR: [
      { user_id: userId },
      { user_id: null }, // broadcast
    ],
  };

  if (isRead !== undefined) {
    where.is_read = isRead;
  }

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
    }),
    prisma.notification.count({ where }),
  ]);

  return {
    notifications,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

const markAsRead = async (notificationId) => {
  return await prisma.notification.update({
    where: { id: Number(notificationId) },
    data: { is_read: true },
  });
};

module.exports = {
  createNotification,
  checkAndNotifyTargetAchievement,
  getUserNotifications,
  markAsRead,
};
