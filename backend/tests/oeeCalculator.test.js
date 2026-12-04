const { calculateOEE } = require('../src/services/oeeCalculator');

describe('OEE Calculator Service', () => {
  it('should calculate OEE correctly with standard inputs', () => {
    // 8 hour shift = 480 minutes planned
    // 60 minutes downtime -> 420 minutes operating = 25200 seconds
    // 5000 items produced in 420 minutes
    // Ideal cycle time = 4.5 seconds
    // Ideal time for 5000 = 22500 seconds
    // Performance = 22500 / 25200 * 100 = 89.29%
    // Availability = 420 / 480 * 100 = 87.5%
    // 4850 good out of 5000 -> Quality = 4850 / 5000 * 100 = 97.0%
    // OEE = (87.5 * 89.29 * 97.0) / 10000 = 75.78%

    const result = calculateOEE({
      plannedProductionMinutes: 480,
      downtimeMinutes: 60,
      idealCycleTimeSeconds: 4.5,
      totalQuantity: 5000,
      goodQuantity: 4850,
    });

    expect(result.planned_production_minutes).toBe(480);
    expect(result.downtime_minutes).toBe(60);
    expect(result.operating_minutes).toBe(420);
    expect(result.availability).toBe(87.5);
    expect(result.performance).toBe(89.29);
    expect(result.quality).toBe(97.0);
    expect(result.oee).toBe(75.78);
    expect(result.status).toBe('Good');
  });

  it('should achieve World Class status when metrics exceed 85%', () => {
    // 480 mins, 20 mins downtime -> 460 mins operating (27600s)
    // 6000 items, cycle time 4.5s -> 27000s -> Performance = 97.83%
    // Availability = 460 / 480 = 95.83%
    // 5980 good / 6000 = 99.67% Quality
    // OEE = 95.83 * 97.83 * 99.67 / 10000 = 93.44%
    const result = calculateOEE({
      plannedProductionMinutes: 480,
      downtimeMinutes: 20,
      idealCycleTimeSeconds: 4.5,
      totalQuantity: 6000,
      goodQuantity: 5980,
    });

    expect(result.oee).toBeGreaterThanOrEqual(85);
    expect(result.status).toBe('World Class');
  });

  it('should return 0 availability and OEE if downtime equals or exceeds planned time', () => {
    const result = calculateOEE({
      plannedProductionMinutes: 480,
      downtimeMinutes: 480,
      idealCycleTimeSeconds: 5,
      totalQuantity: 0,
      goodQuantity: 0,
    });

    expect(result.operating_minutes).toBe(0);
    expect(result.availability).toBe(0);
    expect(result.performance).toBe(0);
    expect(result.quality).toBe(0);
    expect(result.oee).toBe(0);
    expect(result.status).toBe('Poor');
  });

  it('should handle zero production gracefully', () => {
    const result = calculateOEE({
      plannedProductionMinutes: 480,
      downtimeMinutes: 100,
      idealCycleTimeSeconds: 5,
      totalQuantity: 0,
      goodQuantity: 0,
    });

    expect(result.availability).toBe(79.17);
    expect(result.performance).toBe(0);
    expect(result.quality).toBe(0);
    expect(result.oee).toBe(0);
  });
});
