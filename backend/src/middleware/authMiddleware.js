const jwt = require('jsonwebtoken');
const { prisma } = require('../config/database');
const { errorResponse } = require('../utils/response');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Authentication required. Bearer token missing.', null, 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return errorResponse(res, 'Authentication required. Invalid token format.', null, 401);
    }

    const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_production_monitoring_2026';
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return errorResponse(res, 'Token has expired. Please login again.', null, 401);
      }
      return errorResponse(res, 'Invalid or corrupted token.', null, 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        username: true,
        email: true,
        full_name: true,
        role: true,
        is_active: true,
      },
    });

    if (!user) {
      return errorResponse(res, 'User not found or no longer exists.', null, 401);
    }

    if (!user.is_active) {
      return errorResponse(res, 'User account is deactivated. Contact administrator.', null, 403);
    }

    req.user = user;
    next();
  } catch (error) {
    return errorResponse(res, 'Authentication failed: ' + error.message, null, 500);
  }
};

module.exports = authMiddleware;
