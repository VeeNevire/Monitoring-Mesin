const { z } = require('zod');

const createDowntimeSchema = z.object({
  mesin_id: z.coerce.number().int().positive('mesin_id must be a positive integer'),
  reason_id: z.coerce.number().int().positive('reason_id must be a positive integer'),
  shift_id: z.coerce.number().int().positive().optional().nullable(),
  start_time: z.string().datetime({ message: 'start_time must be a valid ISO 8601 datetime' }),
  end_time: z.string().datetime({ message: 'end_time must be a valid ISO 8601 datetime' }).optional().nullable(),
  action_taken: z.string().max(1000).optional().nullable(),
}).refine((data) => {
  if (data.end_time && new Date(data.end_time) <= new Date(data.start_time)) {
    return false;
  }
  return true;
}, {
  message: 'end_time must be after start_time',
  path: ['end_time'],
});

const resolveDowntimeSchema = z.object({
  end_time: z.string().datetime({ message: 'end_time must be a valid ISO 8601 datetime' }).optional(),
  action_taken: z.string().min(3, 'action_taken description is required (min 3 chars)').max(1000),
});

const updateDowntimeSchema = z.object({
  mesin_id: z.coerce.number().int().positive().optional(),
  reason_id: z.coerce.number().int().positive().optional(),
  shift_id: z.coerce.number().int().positive().optional().nullable(),
  start_time: z.string().datetime().optional(),
  end_time: z.string().datetime().optional().nullable(),
  action_taken: z.string().max(1000).optional().nullable(),
  status: z.enum(['OPEN', 'RESOLVED']).optional(),
});

module.exports = {
  createDowntimeSchema,
  resolveDowntimeSchema,
  updateDowntimeSchema,
};
