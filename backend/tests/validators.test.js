const { createProduksiSchema } = require('../src/validators/produksiValidator');
const { createDowntimeSchema, resolveDowntimeSchema } = require('../src/validators/downtimeValidator');
const { createTargetSchema } = require('../src/validators/targetValidator');

describe('Zod Request Validators', () => {
  describe('Produksi Validator', () => {
    it('should validate valid production input', () => {
      const valid = {
        mesin_id: 1,
        product_id: 2,
        shift_id: 1,
        production_date: '2026-11-22',
        good_quantity: 95,
        reject_quantity: 5,
        total_quantity: 100,
        notes: 'Shift run smoothly',
      };

      const result = createProduksiSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject when good + reject does not equal total_quantity', () => {
      const invalid = {
        mesin_id: 1,
        product_id: 2,
        shift_id: 1,
        production_date: '2026-11-22',
        good_quantity: 80,
        reject_quantity: 10,
        total_quantity: 100, // 80 + 10 != 100
      };

      const result = createProduksiSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('total_quantity must equal the sum of good_quantity and reject_quantity');
    });

    it('should reject negative quantities', () => {
      const invalid = {
        mesin_id: 1,
        product_id: 2,
        shift_id: 1,
        production_date: '2026-11-22',
        good_quantity: -10,
        reject_quantity: 5,
      };

      const result = createProduksiSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('should reject invalid date format', () => {
      const invalid = {
        mesin_id: 1,
        product_id: 2,
        shift_id: 1,
        production_date: '22-11-2026',
        good_quantity: 10,
        reject_quantity: 0,
      };

      const result = createProduksiSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('YYYY-MM-DD');
    });
  });

  describe('Downtime Validator', () => {
    it('should validate valid downtime creation', () => {
      const valid = {
        mesin_id: 1,
        reason_id: 3,
        start_time: '2026-11-22T08:00:00Z',
      };

      const result = createDowntimeSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject if end_time is earlier than start_time', () => {
      const invalid = {
        mesin_id: 1,
        reason_id: 3,
        start_time: '2026-11-22T10:00:00Z',
        end_time: '2026-11-22T09:00:00Z',
      };

      const result = createDowntimeSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      expect(result.error.issues[0].message).toContain('end_time must be after start_time');
    });

    it('should validate resolve downtime payload', () => {
      const validResolve = {
        action_taken: 'Replaced broken hydraulic hose and refilled oil',
      };

      const result = resolveDowntimeSchema.safeParse(validResolve);
      expect(result.success).toBe(true);
    });
  });

  describe('Target Validator', () => {
    it('should validate valid target input', () => {
      const valid = {
        mesin_id: 1,
        product_id: 1,
        shift_id: 1,
        target_date: '2026-11-22',
        target_quantity: 1000,
      };

      const result = createTargetSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject zero or negative target quantity', () => {
      const invalid = {
        mesin_id: 1,
        product_id: 1,
        shift_id: 1,
        target_date: '2026-11-22',
        target_quantity: 0,
      };

      const result = createTargetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });
});
