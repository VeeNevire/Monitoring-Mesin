const roleMiddleware = require('../src/middleware/roleMiddleware');

describe('Middleware Tests', () => {
  describe('roleMiddleware', () => {
    it('should allow access if user has one of allowed roles', () => {
      const middleware = roleMiddleware(['ADMIN', 'SUPERVISOR']);
      const req = { user: { role: 'ADMIN' } };
      const res = {};
      const next = jest.fn();

      middleware(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('should be case-insensitive for role matching', () => {
      const middleware = roleMiddleware(['operator']);
      const req = { user: { role: 'OPERATOR' } };
      const res = {};
      const next = jest.fn();

      middleware(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('should block access and return 403 if user lacks required role', () => {
      const middleware = roleMiddleware(['ADMIN']);
      const req = { user: { role: 'OPERATOR' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const next = jest.fn();

      middleware(req, res, next);
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringContaining('Access denied'),
        })
      );
    });

    it('should return 401 if user is not attached to request', () => {
      const middleware = roleMiddleware(['ADMIN']);
      const req = {};
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const next = jest.fn();

      middleware(req, res, next);
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(401);
    });
  });
});
