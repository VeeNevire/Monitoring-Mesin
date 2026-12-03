/**
 * Standard API Response Utilities
 */

const successResponse = (res, message = 'Success', data = null, statusCode = 200, meta = null) => {
  const response = {
    success: true,
    message,
    data,
  };

  if (meta) {
    response.pagination = meta;
  }

  return res.status(statusCode).json(response);
};

const errorResponse = (res, message = 'Internal Server Error', errors = null, statusCode = 500) => {
  const response = {
    success: false,
    message,
    errors: errors ? (Array.isArray(errors) ? errors : [errors]) : [],
  };

  return res.status(statusCode).json(response);
};

module.exports = {
  successResponse,
  errorResponse,
};
