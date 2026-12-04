const { prisma } = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const { logActivity } = require('../services/activityLogService');

const getTargets = async (req, res) => {
  try {
    const { mesinId, productId, shiftId, targetDate, page = 1, limit = 10 } = req.query;
    const where = {};

    if (mesinId) where.mesin_id = Number(mesinId);
    if (productId) where.product_id = Number(productId);
    if (shiftId) where.shift_id = Number(shiftId);
    if (targetDate) where.target_date = new Date(targetDate);

    const take = Number(limit);
    const skip = (Number(page) - 1) * take;

    const [targets, total] = await Promise.all([
      prisma.targetProduksi.findMany({
        where,
        include: {
          mesin: { select: { id: true, code: true, name: true } },
          product: { select: { id: true, sku: true, name: true } },
          shift: { select: { id: true, name: true, start_time: true, end_time: true } },
          creator: { select: { id: true, username: true, full_name: true } },
          _count: { select: { produksi_logs: true } },
        },
        orderBy: { target_date: 'desc' },
        take,
        skip,
      }),
      prisma.targetProduksi.count({ where }),
    ]);

    return successResponse(res, 'Targets retrieved successfully', targets, 200, {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take) || 1,
    });
  } catch (error) {
    return errorResponse(res, 'Failed to fetch targets: ' + error.message, null, 500);
  }
};

const createTarget = async (req, res) => {
  try {
    const { mesin_id, product_id, shift_id, target_date, target_quantity } = req.body;
    const targetDate = new Date(target_date);

    // Check if duplicate target exists for this machine + product + shift + date
    const existing = await prisma.targetProduksi.findUnique({
      where: {
        mesin_id_product_id_shift_id_target_date: {
          mesin_id: Number(mesin_id),
          product_id: Number(product_id),
          shift_id: Number(shift_id),
          target_date: targetDate,
        },
      },
    });

    if (existing) {
      return errorResponse(
        res,
        'A target already exists for this machine, product, shift, and date combination.',
        null,
        409
      );
    }

    const target = await prisma.targetProduksi.create({
      data: {
        mesin_id: Number(mesin_id),
        product_id: Number(product_id),
        shift_id: Number(shift_id),
        target_date: targetDate,
        target_quantity: Number(target_quantity),
        created_by: req.user.id,
      },
      include: {
        mesin: true,
        product: true,
        shift: true,
      },
    });

    await logActivity({
      userId: req.user.id,
      action: 'CREATE',
      module: 'TARGET',
      details: { target_id: target.id, target_quantity },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Target created successfully', target, 201);
  } catch (error) {
    return errorResponse(res, 'Failed to create target: ' + error.message, null, 500);
  }
};

const updateTarget = async (req, res) => {
  try {
    const { id } = req.params;
    const { mesin_id, product_id, shift_id, target_date, target_quantity } = req.body;

    const existing = await prisma.targetProduksi.findUnique({
      where: { id: Number(id) },
    });

    if (!existing) {
      return errorResponse(res, `Target with ID ${id} not found`, null, 404);
    }

    const data = {};
    if (mesin_id) data.mesin_id = Number(mesin_id);
    if (product_id) data.product_id = Number(product_id);
    if (shift_id) data.shift_id = Number(shift_id);
    if (target_date) data.target_date = new Date(target_date);
    if (target_quantity !== undefined) data.target_quantity = Number(target_quantity);

    const updated = await prisma.targetProduksi.update({
      where: { id: Number(id) },
      data,
      include: {
        mesin: true,
        product: true,
        shift: true,
      },
    });

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE',
      module: 'TARGET',
      details: { target_id: id, updated_fields: Object.keys(data) },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Target updated successfully', updated);
  } catch (error) {
    return errorResponse(res, 'Failed to update target: ' + error.message, null, 500);
  }
};

const deleteTarget = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.targetProduksi.findUnique({
      where: { id: Number(id) },
    });

    if (!existing) {
      return errorResponse(res, `Target with ID ${id} not found`, null, 404);
    }

    await prisma.targetProduksi.delete({
      where: { id: Number(id) },
    });

    await logActivity({
      userId: req.user.id,
      action: 'DELETE',
      module: 'TARGET',
      details: { target_id: id },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Target deleted successfully', null);
  } catch (error) {
    return errorResponse(res, 'Failed to delete target: ' + error.message, null, 500);
  }
};

module.exports = {
  getTargets,
  createTarget,
  updateTarget,
  deleteTarget,
};
