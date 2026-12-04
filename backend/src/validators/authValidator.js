const { z } = require('zod');

const loginSchema = z.object({
  username: z.string().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
});

const registerUserSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').max(50),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  role: z.enum(['ADMIN', 'OPERATOR', 'SUPERVISOR', 'MANAGER']).default('OPERATOR'),
});

module.exports = {
  loginSchema,
  registerUserSchema,
};
