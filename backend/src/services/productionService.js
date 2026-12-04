const { prisma } = require('../config/database');
const { logActivity } = require('./activityLogService');
const { checkAndNotifyTargetAchievement, createNotification } = require('./notificationService');

/**
 * Get paginated list of production records with filters
 */
const getAllProduksi = async ({
  page = 1,
  limit = 10,
  mesinId,
  productId,
  shiftId,
  status,
  startDate,
  endDate,
} = {}) => {
  const where = {};

  if (mesinId) where.mesin_id = Number(mesinId);
  if (productId) where.product_id = Number(productId);
  if (shiftId) where.shift_id = Number(shiftId);
  if (status) where.status = status;

  if (startDate || endDate) {
    where.production_date = {};
    if (startDate) where.production_date.gte = new Date(startDate);
    if (endDate) where.production_date.lte = new Date(endDate);
  }

  const take = Number(limit);
  const skip = (Number(page) - 1) * take;

  const [records, total] = await Promise.all([
    prisma.produksiLog.findMany({
      where,
      include: {
        mesin: {
          select: { id: true, name: true, code: true },
        },
        product: {
          select: { id: true, name: true, sku: true, cycle_time: true },
        },
        shift: {
          select: { id: true, name: true, start_time: true, end_time: true },
        },
        operator: {
          select: { id: true, username: true, full_name: true },
        },
        verifier: {
          select: { id: true, username: true, full_name: true },
        },
        target: {
          select: { id: true, target_quantity: true },
        },
      },
      orderBy: { production_date: 'desc' },
      take,
      skip,
    }),
    prisma.produksiLog.count({ where }),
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
 * Get production detail by ID
 */
const getProduksiById = async (id) => {
  return await prisma.produksiLog.findUnique({
    where: { id: Number(id) },
    include: {
      mesin: true,
      product: true,
      shift: true,
      operator: {
        select: { id: true, username: true, full_name: true, role: true },
      },
      verifier: {
        select: { id: true, username: true, full_name: true, role: true },
      },
      target: true,
    },
  });
};

/**
 * Create new production log
 */
const createProduksi = async ({ userId, data, ipAddress }) => {
  const good = Number(data.good_quantity);
  const reject = Number(data.reject_quantity);
  const total = data.total_quantity !== undefined ? Number(data.total_quantity) : good + reject;

  const productionDate = new Date(data.production_date);

  return await prisma.$transaction(async (tx) => {
    // 1. Verify existence of machine, product, and shift
    const [mesin, product, shift] = await Promise.all([
      tx.mesin.findUnique({ where: { id: data.mesin_id } }),
      tx.product.findUnique({ where: { id: data.product_id } }),
      tx.shift.findUnique({ where: { id: data.shift_id } }),
    ]);

    if (!mesin) throw new Error(`Mesin with ID ${data.mesin_id} not found`);
    if (!product) throw new Error(`Product with ID ${data.product_id} not found`);
    if (!shift) throw new Error(`Shift with ID ${data.shift_id} not found`);

    // 2. Find matching target if not provided
    let targetId = data.target_id || null;
    if (!targetId) {
      const existingTarget = await tx.targetProduksi.findFirst({
        where: {
          mesin_id: data.mesin_id,
          product_id: data.product_id,
          shift_id: data.shift_id,
          target_date: productionDate,
        },
      });
      if (existingTarget) {
        targetId = existingTarget.id;
      }
    }

    // 3. Create production record
    const produksi = await tx.produksiLog.create({
      data: {
        mesin_id: data.mesin_id,
        product_id: data.product_id,
        shift_id: data.shift_id,
        user_id: userId,
        target_id: targetId,
        production_date: productionDate,
        good_quantity: good,
        reject_quantity: reject,
        total_quantity: total,
        notes: data.notes || null,
        status: 'PENDING',
      },
      include: {
        mesin: true,
        product: true,
        shift: true,
      },
    });

    // 4. Update machine status to RUNNING if IDLE
    if (mesin.status === 'IDLE') {
      await tx.mesin.update({
        where: { id: mesin.id },
        data: { status: 'RUNNING' },
      });
    }

    // 5. Activity log
    await logActivity({
      userId,
      action: 'CREATE',
      module: 'PRODUKSI',
      details: { produksi_id: produksi.id, total_quantity: total, good_quantity: good },
      ipAddress,
    });

    // 6. Check target achievement
    if (targetId) {
      // Aggregate total good quantity for this target
      const agg = await tx.produksiLog.aggregate({
        where: { target_id: targetId },
        _sum: { good_quantity: true },
      });
      const totalGood = (agg._sum.good_quantity || 0) + good;
      // We trigger notification asynchronously outside transaction
      setImmediate(() => {
        checkAndNotifyTargetAchievement(targetId, totalGood);
      });
    }

    return produksi;
  });
};

/**
 * Update production log
 */
const updateProduksi = async (id, { userId, role, data, ipAddress }) => {
  const existing = await prisma.produksiLog.findUnique({
    where: { id: Number(id) },
  });

  if (!existing) {
    throw new Error('Production record not found');
  }

  // Guideline 9: Don't modify or delete verified records without proper authorization & audit
  if (existing.status === 'VERIFIED' && role !== 'ADMIN' && role !== 'SUPERVISOR') {
    throw new Error('This production record has been verified. Only Supervisors or Admins can modify verified records.');
  }

  const updateData = {};
  if (data.mesin_id) updateData.mesin_id = data.mesin_id;
  if (data.product_id) updateData.product_id = data.product_id;
  if (data.shift_id) updateData.shift_id = data.shift_id;
  if (data.production_date) updateData.production_date = new Date(data.production_date);
  if (data.notes !== undefined) updateData.notes = data.notes;
  if (data.target_id !== undefined) updateData.target_id = data.target_id;

  const good = data.good_quantity !== undefined ? Number(data.good_quantity) : existing.good_quantity;
  const reject = data.reject_quantity !== undefined ? Number(data.reject_quantity) : existing.reject_quantity;
  const total = data.total_quantity !== undefined ? Number(data.total_quantity) : good + reject;

  updateData.good_quantity = good;
  updateData.reject_quantity = reject;
  updateData.total_quantity = total;

  if (data.status) {
    updateData.status = data.status;
  }

  const updated = await prisma.produksiLog.update({
    where: { id: Number(id) },
    data: updateData,
    include: {
      mesin: true,
      product: true,
      shift: true,
    },
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    module: 'PRODUKSI',
    details: {
      produksi_id: id,
      previous: { good: existing.good_quantity, reject: existing.reject_quantity, total: existing.total_quantity },
      updated: { good, reject, total },
      was_verified: existing.status === 'VERIFIED',
    },
    ipAddress,
  });

  return updated;
};

/**
 * Delete production log
 */
const deleteProduksi = async (id, { userId, role, ipAddress }) => {
  const existing = await prisma.produksiLog.findUnique({
    where: { id: Number(id) },
  });

  if (!existing) {
    throw new Error('Production record not found');
  }

  // Guideline 9: Never delete verified production records without supervisor/admin authorization and audit
  if (existing.status === 'VERIFIED' && role !== 'ADMIN' && role !== 'SUPERVISOR') {
    throw new Error('Verified production records cannot be deleted by operators. Please contact a Supervisor or Admin.');
  }

  const deleted = await prisma.produksiLog.delete({
    where: { id: Number(id) },
  });

  await logActivity({
    userId,
    action: 'DELETE',
    module: 'PRODUKSI',
    details: {
      deleted_record_id: id,
      mesin_id: existing.mesin_id,
      product_id: existing.product_id,
      total_quantity: existing.total_quantity,
      verified_status: existing.status,
    },
    ipAddress,
  });

  return deleted;
};

/**
 * Verify production log by supervisor
 */
const verifyProduksi = async (id, { supervisorId, status, notes, ipAddress }) => {
  const existing = await prisma.produksiLog.findUnique({
    where: { id: Number(id) },
  });

  if (!existing) {
    throw new Error('Production record not found');
  }

  const updated = await prisma.produksiLog.update({
    where: { id: Number(id) },
    data: {
      status,
      verified_by: supervisorId,
      verified_at: new Date(),
      notes: notes ? `${existing.notes ? existing.notes + ' | ' : ''}Verification note: ${notes}` : existing.notes,
    },
    include: {
      verifier: {
        select: { id: true, username: true, full_name: true },
      },
    },
  });

  await logActivity({
    userId: supervisorId,
    action: 'VERIFY',
    module: 'PRODUKSI',
    details: { produksi_id: id, status, notes },
    ipAddress,
  });

  // Notify operator
  await createNotification({
    userId: existing.user_id,
    title: `Status Produksi Diperbarui: ${status}`,
    message: `Catatan produksi #${id} Anda telah diverifikasi dengan status ${status}.`,
    type: status === 'VERIFIED' ? 'INFO' : 'WARNING',
  });

  return updated;
};

module.exports = {
  getAllProduksi,
  getProduksiById,
  createProduksi,
  updateProduksi,
  deleteProduksi,
  verifyProduksi,
};
