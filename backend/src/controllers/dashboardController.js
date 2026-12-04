const reportService = require('../services/reportService');
const { successResponse, errorResponse } = require('../utils/response');

const getDashboard = async (req, res) => {
  try {
    const data = await reportService.getDashboardData();
    return successResponse(res, 'Dashboard data retrieved successfully', data);
  } catch (error) {
    return errorResponse(res, 'Failed to fetch dashboard data: ' + error.message, null, 500);
  }
};

module.exports = {
  getDashboard,
};
