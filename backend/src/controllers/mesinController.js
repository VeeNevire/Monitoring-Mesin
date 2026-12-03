const { prisma } = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const { logActivity } = require('../services/activityLogService');

const getMesinList = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const where = {};

    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }

    const take = Number(limit);
    const skip = (Number(page) - 1) * take;

    const [machines, total] = await Promise.all([
      prisma.mesin.findMany({
        where,
        orderBy: { code: 'asc' },
        take,
        skip,
      }),
      prisma.mesin.count({ where }),
    ]);

    return successResponse(res, 'Mesin list retrieved successfully', machines, 200, {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take) || 1,
    });
  } catch (error) {
    return errorResponse(res, 'Failed to fetch mesin list: ' + error.message, null, 500);
  }
};

const getMesinById = async (req, res) => {
  try {
    const { id } = req.params;
    const machine = await prisma.mesin.findUnique({
      where: { id: Number(id) },
      include: {
        downtime_logs: {
          where: { status: 'OPEN' },
          include: { reason: true },
        },
        maintenance_logs: {
          take: 5,
          orderBy: { start_time: 'desc' },
        },
      },
    });

    if (!machine) {
      return errorResponse(res, `Mesin with ID ${id} not found`, null, 404);
    }

    return successResponse(res, 'Mesin detail retrieved successfully', machine);
  } catch (error) {
    return errorResponse(res, 'Failed to fetch mesin detail: ' + error.message, null, 500);
  }
};

const createMesin = async (req, res) => {
  try {
    const { code, name, status, capacity_per_hour } = req.body;

    const machine = await prisma.mesin.create({
      data: {
        code,
        name,
        status: status || 'IDLE',
        capacity_per_hour: capacity_per_hour ? Number(capacity_per_hour) : null,
      },
    });

    await logActivity({
      userId: req.user?.id,
      action: 'CREATE',
      module: 'MESIN',
      details: { mesin_id: machine.id, code: machine.code, name: machine.name },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Mesin created successfully', machine, 201);
  } catch (error) {
    return errorResponse(res, 'Failed to create mesin: ' + error.message, null, 500);
  }
};

const updateMesin = async (req, res) => {
  try {
    const { id } = req.params;
    const { code, name, status, capacity_per_hour } = req.body;

    const existing = await prisma.mesin.findUnique({ where: { id: Number(id) } });
    if (!existing) {
      return errorResponse(res, `Mesin with ID ${id} not found`, null, 404);
    }

    const data = {};
    if (code) data.code = code;
    if (name) data.name = name;
    if (status) data.status = status;
    if (capacity_per_hour !== undefined) {
      data.capacity_per_hour = capacity_per_hour ? Number(capacity_per_hour) : null;
    }

    const updated = await prisma.mesin.update({
      where: { id: Number(id) },
      data,
    });

    await logActivity({
      userId: req.user?.id,
      action: 'UPDATE',
      module: 'MESIN',
      details: { mesin_id: id, updated_fields: Object.keys(data) },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Mesin updated successfully', updated);
  } catch (error) {
    return errorResponse(res, 'Failed to update mesin: ' + error.message, null, 500);
  }
};

const deleteMesin = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.mesin.findUnique({ where: { id: Number(id) } });
    if (!existing) {
      return errorResponse(res, `Mesin with ID ${id} not found`, null, 404);
    }

    await prisma.mesin.delete({
      where: { id: Number(id) },
    });

    await logActivity({
      userId: req.user?.id,
      action: 'DELETE',
      module: 'MESIN',
      details: { mesin_id: id, code: existing.code, name: existing.name },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Mesin deleted successfully', null);
  } catch (error) {
    return errorResponse(res, 'Failed to delete mesin: ' + error.message, null, 500);
  }
};

module.exports = {
  getMesinList,
  getMesinById,
  createMesin,
  updateMesin,
  deleteMesin,
};
