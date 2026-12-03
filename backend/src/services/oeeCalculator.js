/**
 * OEE (Overall Equipment Effectiveness) Calculator Service
 *
 * Formulas:
 * 1. Availability = (Operating Time / Planned Production Time) * 100
 *    - Planned Production Time: Total scheduled working time (minutes)
 *    - Operating Time = Planned Production Time - Downtime (minutes)
 *
 * 2. Performance = ((Ideal Cycle Time * Total Production) / Operating Time) * 100
 *    - Ideal Cycle Time: In seconds per unit
 *    - Total Production: Total count of items produced (good + reject)
 *    - Operating Time in seconds = Operating Time in minutes * 60
 *
 * 3. Quality = (Good Quantity / Total Quantity) * 100
 *
 * 4. OEE = (Availability * Performance * Quality) / 10000
 *    (Equivalent to Availability% * Performance% * Quality%)
 */

/**
 * Calculate OEE metrics from raw production parameters
 * @param {Object} params
 * @param {number} params.plannedProductionMinutes - Planned production time in minutes (e.g. 480 for 8h)
 * @param {number} params.downtimeMinutes - Total downtime in minutes
 * @param {number} params.idealCycleTimeSeconds - Ideal cycle time in seconds per piece
 * @param {number} params.totalQuantity - Total items produced (good + reject)
 * @param {number} params.goodQuantity - Good quality items produced
 * @returns {Object} Calculated OEE metrics
 */
const calculateOEE = ({
  plannedProductionMinutes,
  downtimeMinutes = 0,
  idealCycleTimeSeconds,
  totalQuantity,
  goodQuantity,
}) => {
  const plannedTime = Number(plannedProductionMinutes) || 0;
  const downtime = Number(downtimeMinutes) || 0;
  const cycleTime = Number(idealCycleTimeSeconds) || 0;
  const total = Number(totalQuantity) || 0;
  const good = Number(goodQuantity) || 0;

  // 1. Operating Time
  const operatingMinutes = Math.max(0, plannedTime - downtime);
  const operatingSeconds = operatingMinutes * 60;

  // 2. Availability
  let availability = 0;
  if (plannedTime > 0) {
    availability = (operatingMinutes / plannedTime) * 100;
  }
  availability = Math.min(100, Math.max(0, availability));

  // 3. Performance
  let performance = 0;
  if (operatingSeconds > 0 && cycleTime > 0 && total > 0) {
    performance = ((cycleTime * total) / operatingSeconds) * 100;
  }
  // While mathematically performance can exceed 100% if speed was faster than ideal,
  // we round and keep realistic values
  performance = Math.max(0, performance);

  // 4. Quality
  let quality = 0;
  if (total > 0) {
    quality = (good / total) * 100;
  } else if (operatingMinutes === 0) {
    quality = 0;
  }
  quality = Math.min(100, Math.max(0, quality));

  // 5. OEE Calculation
  const oee = (availability * performance * quality) / 10000;

  // World class status benchmark
  // World Class: Availability >= 90%, Performance >= 95%, Quality >= 99.9%, OEE >= 85%
  let status = 'Poor';
  if (oee >= 85) {
    status = 'World Class';
  } else if (oee >= 70) {
    status = 'Good';
  } else if (oee >= 50) {
    status = 'Acceptable';
  }

  return {
    planned_production_minutes: round(plannedTime),
    downtime_minutes: round(downtime),
    operating_minutes: round(operatingMinutes),
    total_quantity: total,
    good_quantity: good,
    reject_quantity: Math.max(0, total - good),
    ideal_cycle_time_seconds: cycleTime,
    availability: round(availability),
    performance: round(performance),
    quality: round(quality),
    oee: round(oee),
    status,
  };
};

const round = (val, decimals = 2) => {
  return Number(Math.round(val + 'e' + decimals) + 'e-' + decimals);
};

module.exports = {
  calculateOEE,
  round,
};
