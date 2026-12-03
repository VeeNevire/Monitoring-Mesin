const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const { logActivity } = require('../services/activityLogService');

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Search by username or email
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username },
          { email: username },
        ],
      },
    });

    if (!user) {
      return errorResponse(res, 'Invalid credentials. User not found.', null, 401);
    }

    if (!user.is_active) {
      return errorResponse(res, 'Account is deactivated. Please contact administrator.', null, 403);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return errorResponse(res, 'Invalid credentials. Incorrect password.', null, 401);
    }

    const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_production_monitoring_2026';
    const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      secret,
      { expiresIn }
    );

    const userData = {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    };

    await logActivity({
      userId: user.id,
      action: 'LOGIN',
      module: 'AUTH',
      details: { username: user.username },
      ipAddress: req.ip,
    });

    return successResponse(res, 'Login successful', {
      token,
      user: userData,
    });
  } catch (error) {
    return errorResponse(res, 'Login error: ' + error.message, null, 500);
  }
};

const getMe = async (req, res) => {
  try {
    return successResponse(res, 'User profile retrieved successfully', req.user);
  } catch (error) {
    return errorResponse(res, 'Error retrieving profile: ' + error.message, null, 500);
  }
};

const logout = async (req, res) => {
  try {
    if (req.user) {
      await logActivity({
        userId: req.user.id,
        action: 'LOGOUT',
        module: 'AUTH',
        details: { username: req.user.username },
        ipAddress: req.ip,
      });
    }

    return successResponse(res, 'Logout successful', null);
  } catch (error) {
    return errorResponse(res, 'Logout error: ' + error.message, null, 500);
  }
};

module.exports = {
  login,
  getMe,
  logout,
};
