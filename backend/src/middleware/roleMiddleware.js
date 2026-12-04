const { errorResponse } = require('../utils/response');

/**
 * Middleware to restrict access based on user roles
 * @param {string[]|string} allowedRoles - Single role or array of allowed roles
 */
const roleMiddleware = (allowedRoles) => {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return errorResponse(res, 'Access denied. User not authenticated or role missing.', null, 401);
    }

    const userRole = String(req.user.role).toUpperCase();
    const upperAllowed = roles.map((r) => String(r).toUpperCase());

    if (!upperAllowed.includes(userRole)) {
      return errorResponse(
        res,
        `Access denied. You do not have permission to perform this action. Required role: ${roles.join(', ')}`,
        null,
        403
      );
    }

    next();
  };
};

module.exports = roleMiddleware;
