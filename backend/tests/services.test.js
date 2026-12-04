const { round, calculateOEE } = require('../src/services/oeeCalculator');

describe('Services Unit Tests', () => {
  describe('OEE Calculator Details', () => {
    it('should correctly round numbers to 2 decimal places', () => {
      expect(round(12.3456)).toBe(12.35);
      expect(round(12.3444)).toBe(12.34);
      expect(round(0)).toBe(0);
      expect(round(100)).toBe(100);
    });

    it('should calculate OEE with partial downtime and high scrap correctly', () => {
      const result = calculateOEE({
        plannedProductionMinutes: 480,
        downtimeMinutes: 120, // 360 mins operating = 21600s
        idealCycleTimeSeconds: 10,
        totalQuantity: 2000, // 20000s ideal / 21600s = 92.59%
        goodQuantity: 1500, // 500 scrap -> 1500/2000 = 75%
      });

      expect(result.operating_minutes).toBe(360);
      expect(result.availability).toBe(75.0); // 360/480 = 75%
      expect(result.performance).toBe(92.59);
      expect(result.quality).toBe(75.0);
      // OEE = 0.75 * 0.9259 * 0.75 * 100 = 52.08%
      expect(result.oee).toBe(52.08);
      expect(result.status).toBe('Acceptable');
    });

    it('should label OEE as Poor when below 50%', () => {
      const result = calculateOEE({
        plannedProductionMinutes: 480,
        downtimeMinutes: 300,
        idealCycleTimeSeconds: 5,
        totalQuantity: 500,
        goodQuantity: 300,
      });

      expect(result.oee).toBeLessThan(50);
      expect(result.status).toBe('Poor');
    });
  });
});
