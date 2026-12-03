const { z } = require('zod');

const createProduksiSchema = z.object({
  mesin_id: z.coerce.number().int().positive('mesin_id must be a positive integer'),
  product_id: z.coerce.number().int().positive('product_id must be a positive integer'),
  shift_id: z.coerce.number().int().positive('shift_id must be a positive integer'),
  production_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'production_date must be in YYYY-MM-DD format'),
  good_quantity: z.coerce.number().int().min(0, 'good_quantity cannot be negative'),
  reject_quantity: z.coerce.number().int().min(0, 'reject_quantity cannot be negative'),
  total_quantity: z.coerce.number().int().min(0, 'total_quantity cannot be negative').optional(),
  target_id: z.coerce.number().int().positive().optional().nullable(),
  notes: z.string().max(500, 'notes cannot exceed 500 characters').optional().nullable(),
}).refine((data) => {
  if (data.total_quantity !== undefined && data.total_quantity !== null) {
    return data.good_quantity + data.reject_quantity === data.total_quantity;
  }
  return true;
}, {
  message: 'total_quantity must equal the sum of good_quantity and reject_quantity',
  path: ['total_quantity'],
});

const updateProduksiSchema = z.object({
  mesin_id: z.coerce.number().int().positive().optional(),
  product_id: z.coerce.number().int().positive().optional(),
  shift_id: z.coerce.number().int().positive().optional(),
  production_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'production_date must be in YYYY-MM-DD format').optional(),
  good_quantity: z.coerce.number().int().min(0).optional(),
  reject_quantity: z.coerce.number().int().min(0).optional(),
  total_quantity: z.coerce.number().int().min(0).optional(),
  target_id: z.coerce.number().int().positive().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  status: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
}).refine((data) => {
  if (data.good_quantity !== undefined && data.reject_quantity !== undefined && data.total_quantity !== undefined) {
    return data.good_quantity + data.reject_quantity === data.total_quantity;
  }
  return true;
}, {
  message: 'total_quantity must equal good_quantity + reject_quantity',
  path: ['total_quantity'],
});

const verifyProduksiSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().max(500).optional(),
});

module.exports = {
  createProduksiSchema,
  updateProduksiSchema,
  verifyProduksiSchema,
};
