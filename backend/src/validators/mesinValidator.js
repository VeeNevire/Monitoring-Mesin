const { z } = require('zod');

const createMesinSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters').max(50),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  status: z.enum(['RUNNING', 'IDLE', 'DOWNTIME', 'MAINTENANCE']).default('IDLE'),
  capacity_per_hour: z.coerce.number().int().positive().optional().nullable(),
});

const updateMesinSchema = z.object({
  code: z.string().min(2).max(50).optional(),
  name: z.string().min(2).max(100).optional(),
  status: z.enum(['RUNNING', 'IDLE', 'DOWNTIME', 'MAINTENANCE']).optional(),
  capacity_per_hour: z.coerce.number().int().positive().optional().nullable(),
});

module.exports = {
  createMesinSchema,
  updateMesinSchema,
};
