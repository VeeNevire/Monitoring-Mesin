const { z } = require('zod');

const createTargetSchema = z.object({
  mesin_id: z.coerce.number().int().positive('mesin_id must be a positive integer'),
  product_id: z.coerce.number().int().positive('product_id must be a positive integer'),
  shift_id: z.coerce.number().int().positive('shift_id must be a positive integer'),
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'target_date must be in YYYY-MM-DD format'),
  target_quantity: z.coerce.number().int().positive('target_quantity must be a positive integer'),
});

const updateTargetSchema = z.object({
  mesin_id: z.coerce.number().int().positive().optional(),
  product_id: z.coerce.number().int().positive().optional(),
  shift_id: z.coerce.number().int().positive().optional(),
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'target_date must be in YYYY-MM-DD format').optional(),
  target_quantity: z.coerce.number().int().positive().optional(),
});

module.exports = {
  createTargetSchema,
  updateTargetSchema,
};
