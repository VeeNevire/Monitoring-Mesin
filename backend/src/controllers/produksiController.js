const productionService = require('../services/productionService');
const { successResponse, errorResponse } = require('../utils/response');

const getProduksiList = async (req, res) => {
  try {
    const result = await productionService.getAllProduksi(req.query);
    return successResponse(
      res,
      'Production list retrieved successfully',
      result.records,
      200,
      result.pagination
    );
  } catch (error) {
    return errorResponse(res, 'Failed to fetch production list: ' + error.message, null, 500);
  }
};

const getProduksiById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await productionService.getProduksiById(id);

    if (!item) {
      return errorResponse(res, `Production record with ID ${id} not found`, null, 404);
    }

    return successResponse(res, 'Production detail retrieved successfully', item);
  } catch (error) {
    return errorResponse(res, 'Failed to fetch production record: ' + error.message, null, 500);
  }
};

const createProduksi = async (req, res) => {
  try {
    const item = await productionService.createProduksi({
      userId: req.user.id,
      data: req.body,
      ipAddress: req.ip,
    });

    return successResponse(res, 'Production record created successfully', item, 201);
  } catch (error) {
    const status = error.message.includes('not found') ? 404 : 400;
    return errorResponse(res, error.message, null, status);
  }
};

const updateProduksi = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await productionService.updateProduksi(id, {
      userId: req.user.id,
      role: req.user.role,
      data: req.body,
      ipAddress: req.ip,
    });

    return successResponse(res, 'Production record updated successfully', updated);
  } catch (error) {
    const status = error.message.includes('not found')
      ? 404
      : error.message.includes('verified')
      ? 403
      : 400;
    return errorResponse(res, error.message, null, status);
  }
};

const deleteProduksi = async (req, res) => {
  try {
    const { id } = req.params;
    await productionService.deleteProduksi(id, {
      userId: req.user.id,
      role: req.user.role,
      ipAddress: req.ip,
    });

    return successResponse(res, 'Production record deleted successfully', null);
  } catch (error) {
    const status = error.message.includes('not found')
      ? 404
      : error.message.includes('verified')
      ? 403
      : 400;
    return errorResponse(res, error.message, null, status);
  }
};

const verifyProduksi = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const result = await productionService.verifyProduksi(id, {
      supervisorId: req.user.id,
      status: status || 'VERIFIED',
      notes,
      ipAddress: req.ip,
    });

    return successResponse(res, `Production record ${status.toLowerCase()} successfully`, result);
  } catch (error) {
    const status = error.message.includes('not found') ? 404 : 400;
    return errorResponse(res, error.message, null, status);
  }
};

module.exports = {
  getProduksiList,
  getProduksiById,
  createProduksi,
  updateProduksi,
  deleteProduksi,
  verifyProduksi,
};
