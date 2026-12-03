const { prisma } = require('../config/database');
const { logActivity } = require('./activityLogService');
const { createNotification } = require('./notificationService');

/**
 * Get paginated list of downtime records
 */
const getAllDowntime = async ({
  page = 1,
  limit = 10,
  mesinId,
  reasonId,
  shiftId,
  status,
  startDate,
  endDate,
} = {}) => {
  const where = {};

  if (mesinId) where.mesin_id = Number(mesinId);
  if (reasonId) where.reason_id = Number(reasonId);
  if (shiftId) where.shift_id = Number(shiftId);
  if (status) where.status = status;

  if (startDate || endDate) {
    where.start_time = {};
    if (startDate) where.start_time.gte = new Date(startDate);
    if (endDate) where.start_time.lte = new Date(endDate);
  }

  const take = Number(limit);
  const skip = (Number(page) - 1) * take;

  const [records, total] = await Promise.all([
    prisma.downtimeLog.findMany({
      where,
      include: {
        mesin: {
          select: { id: true, name: true, code: true },
        },
        reason: true,
        shift: true,
        reporter: {
          select: { id: true, username: true, full_name: true },
        },
        resolver: {
          select: { id: true, username: true, full_name: true },
        },
      },
      orderBy: { start_time: 'desc' },
      take,
      skip,
    }),
    prisma.downtimeLog.count({ where }),
  ]);

  return {
    records,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take) || 1,
    },
  };
};

/**
 * Get downtime detail by ID
 */
const getDowntimeById = async (id) => {
  return await prisma.downtimeLog.findUnique({
    where: { id: Number(id) },
    include: {
      mesin: true,
      reason: true,
      shift: true,
      reporter: {
        select: { id: true, username: true, full_name: true, role: true },
      },
      resolver: {
        select: { id: true, username: true, full_name: true, role: true },
      },
    },
  });
};

/**
 * Create a new downtime record
 */
const createDowntime = async ({ userId, data, ipAddress }) => {
  const startTime = new Date(data.start_time);
  let endTime = data.end_time ? new Date(data.end_time) : null;
  let durationMinutes = null;

  if (endTime) {
    durationMinutes = Math.max(0, Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)));
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Check machine and reason exist
    const [mesin, reason] = await Promise.all([
      tx.mesin.findUnique({ where: { id: data.mesin_id } }),
      tx.downtimeReason.findUnique({ where: { id: data.reason_id } }),
    ]);

    if (!mesin) throw new Error(`Mesin with ID ${data.mesin_id} not found`);
    if (!reason) throw new Error(`Downtime reason with ID ${data.reason_id} not found`);

    const status = endTime ? 'RESOLVED' : 'OPEN';

    // 2. Create downtime record
    const downtime = await tx.downtimeLog.create({
      data: {
        mesin_id: data.mesin_id,
        reason_id: data.reason_id,
        shift_id: data.shift_id || null,
        user_id: userId,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: durationMinutes,
        action_taken: data.action_taken || null,
        status,
        resolved_by: endTime ? userId : null,
      },
      include: {
        mesin: true,
        reason: true,
      },
    });

    // 3. Update machine status to DOWNTIME if OPEN
    if (status === 'OPEN') {
      await tx.mesin.update({
        where: { id: data.mesin_id },
        data: { status: 'DOWNTIME' },
      });
    }

    // 4. Log activity
    await logActivity({
      userId,
      action: 'CREATE',
      module: 'DOWNTIME',
      details: {
        downtime_id: downtime.id,
        mesin_id: data.mesin_id,
        reason: reason.category,
        status,
      },
      ipAddress,
    });

    // 5. Broadcast notification if OPEN
    if (status === 'OPEN') {
      setImmediate(() => {
        createNotification({
          title: `⚠️ Mesin Berhenti: ${mesin.name}`,
          message: `Mesin ${mesin.name} (${mesin.code}) mengalami downtime kategori: ${reason.category}. Dimulai sejak ${startTime.toLocaleTimeString('id-ID')}.`,
          type: 'ALERT',
        });
      });
    }

    return downtime;
  });
};

/**
 * Resolve an open downtime record
 */
const resolveDowntime = async (id, { userId, data, ipAddress }) => {
  const existing = await prisma.downtimeLog.findUnique({
    where: { id: Number(id) },
    include: { mesin: true },
  });

  if (!existing) {
    throw new Error('Downtime record not found');
  }

  if (existing.status === 'RESOLVED') {
    throw new Error('This downtime record has already been resolved.');
  }

  const endTime = data.end_time ? new Date(data.end_time) : new Date();
  const startTime = new Date(existing.start_time);

  if (endTime <= startTime) {
    throw new Error('end_time must be later than start_time.');
  }

  const durationMinutes = Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)));

  return await prisma.$transaction(async (tx) => {
    // 1. Update downtime log
    const updated = await tx.downtimeLog.update({
      where: { id: Number(id) },
      data: {
        end_time: endTime,
        duration_minutes: durationMinutes,
        action_taken: data.action_taken,
        status: 'RESOLVED',
        resolved_by: userId,
      },
      include: {
        mesin: true,
        reason: true,
        resolver: {
          select: { id: true, username: true, full_name: true },
        },
      },
    });

    // 2. Check if there are other open downtimes on this machine
    const otherOpen = await tx.downtimeLog.findFirst({
      where: {
        mesin_id: existing.mesin_id,
        status: 'OPEN',
        id: { not: existing.id },
      },
    });

    // If no other open downtime, set machine status back to RUNNING
    if (!otherOpen) {
      await tx.mesin.update({
        where: { id: existing.mesin_id },
        data: { status: 'RUNNING' },
      });
    }

    // 3. Log activity
    await logActivity({
      userId,
      action: 'RESOLVE',
      module: 'DOWNTIME',
      details: {
        downtime_id: id,
        duration_minutes: durationMinutes,
        action_taken: data.action_taken,
      },
      ipAddress,
    });

    // 4. Create notification
    setImmediate(() => {
      createNotification({
        title: `✅ Downtime Terselesaikan: ${existing.mesin.name}`,
        message: `Downtime pada mesin ${existing.mesin.name} telah diselesaikan setelah ${durationMinutes} menit. Solusi: ${data.action_taken}`,
        type: 'INFO',
      });
    });

    return updated;
  });
};

module.exports = {
  getAllDowntime,
  getDowntimeById,
  createDowntime,
  resolveDowntime,
};
