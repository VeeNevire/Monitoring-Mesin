const { errorResponse } = require('../utils/response');

const errorMiddleware = (err, req, res, next) => {
  console.error('[Error Logger]', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.originalUrl,
    method: req.method,
  });

  // Handle Prisma specific errors
  if (err.code === 'P2002') {
    const target = err.meta?.target ? `Duplicate field value: ${err.meta.target}` : 'Unique constraint violation';
    return errorResponse(res, target, [{ message: 'Resource with this unique identifier already exists.' }], 409);
  }

  if (err.code === 'P2025') {
    return errorResponse(res, 'Record not found in database.', [{ message: err.message }], 404);
  }

  if (err.code === 'P2003') {
    return errorResponse(res, 'Foreign key constraint failed.', [{ message: 'Related record does not exist or cannot be deleted.' }], 400);
  }

  // Handle JSON parse error in body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return errorResponse(res, 'Malformed JSON in request body.', [{ message: err.message }], 400);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  return errorResponse(res, message, err.errors || null, statusCode);
};

module.exports = errorMiddleware;
