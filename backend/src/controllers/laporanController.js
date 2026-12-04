const reportService = require('../services/reportService');
const { successResponse, errorResponse } = require('../utils/response');

const getProductionReport = async (req, res) => {
  try {
    const report = await reportService.getProductionReport(req.query);
    return successResponse(res, 'Production report generated successfully', report);
  } catch (error) {
    return errorResponse(res, 'Failed to generate production report: ' + error.message, null, 500);
  }
};

const getDowntimeReport = async (req, res) => {
  try {
    const report = await reportService.getDowntimeReport(req.query);
    return successResponse(res, 'Downtime report generated successfully', report);
  } catch (error) {
    return errorResponse(res, 'Failed to generate downtime report: ' + error.message, null, 500);
  }
};

const getOEEReport = async (req, res) => {
  try {
    const report = await reportService.getOEEReport(req.query);
    return successResponse(res, 'OEE report generated successfully', report);
  } catch (error) {
    return errorResponse(res, 'Failed to generate OEE report: ' + error.message, null, 500);
  }
};

module.exports = {
  getProductionReport,
  getDowntimeReport,
  getOEEReport,
};
