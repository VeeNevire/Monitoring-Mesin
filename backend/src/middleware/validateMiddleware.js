const { ZodError } = require('zod');
const { errorResponse } = require('../utils/response');

/**
 * Zod validation middleware for request body, query, and params
 * @param {import('zod').ZodSchema} schema
 * @param {'body' | 'query' | 'params'} source
 */
const validate = (schema, source = 'body') => {
  return async (req, res, next) => {
    try {
      const dataToValidate = req[source];
      const validatedData = await schema.parseAsync(dataToValidate);
      req[source] = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        return errorResponse(res, 'Validation failed', formattedErrors, 400);
      }
      return errorResponse(res, 'Invalid request data', [error.message], 400);
    }
  };
};

module.exports = validate;
