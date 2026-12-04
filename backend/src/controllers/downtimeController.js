const downtimeService = require('../services/downtimeService');
const { prisma } = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const { logActivity } = require('../services/activityLogService');

const getDowntimeList = async (req, res) => {
  try {
    const result = await downtimeService.getAllDowntime(req.query);
    return successResponse(
      res,
      'Downtime list retrieved successfully',
      result.records,
      200,
      result.pagination
    );
  } catch (error) {
    return errorResponse(res, 'Failed to fetch downtime list: ' + error.message, null, 500);
  }
};

const getDowntimeById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await downtimeService.getDowntimeById(id);

    if (!item) {
      return errorResponse(res, `Downtime record with ID ${id} not found`, null, 404);
    }

    return successResponse(res, 'Downtime detail retrieved successfully', item);
  } catch (error) {
    return errorResponse(res, 'Failed to fetch downtime record: ' + error.message, null, 500);
  }
};

const createDowntime = async (req, res) => {
  try {
    const item = await downtimeService.createDowntime({
      userId: req.user.id,
      data: req.body,
      ipAddress: req.ip,
    });

    return successResponse(res, 'Downtime recorded successfully', item, 201);
  } catch (error) {
    const status = error.message.includes('not found') ? 404 : 400;
    return errorResponse(res, error.message, null, status);
  }
};

const resolveDowntime = async (req, res) => {
  try {
    const { id } = req.params;
    const resolved = await downtimeService.resolveDowntime(id, {
      userId: req.user.id,
      data: req.body,
      ipAddress: req.ip,
    });

    return successResponse(res, 'Downtime resolved successfully', resolved);
  } catch (error) {
    const status = error.message.includes('not found')
      ? 404
      : error.message.includes('already been resolved')
      ? 400
      : 400;
    return errorResponse(res, error.message, null, status);
  }
};

const deleteDowntime = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.downtimeLog.findUnique({
      where: { id: Number(id) },
    });

    if (!existing) {
      return errorResponse(res, `Downtime record with ID ${id} not found`, null, 404);
    }

    await prisma.downtimeLog.delete({
      where: { id: Number(id) },
    });

    await logActivity({
      userId: req.user.id,
      action: 'DELETE',
      module: 'DOWNTIME',
      details: { downtime_id: id, mesin_id: existing.mesin_id },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Downtime record deleted successfully', null);
  } catch (error) {
    return errorResponse(res, 'Failed to delete downtime record: ' + error.message, null, 500);
  }
};

module.exports = {
  getDowntimeList,
  getDowntimeById,
  createDowntime,
  resolveDowntime,
  deleteDowntime,
};
