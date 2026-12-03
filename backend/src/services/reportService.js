const { prisma } = require('../config/database');
const { calculateOEE, round } = require('./oeeCalculator');

/**
 * Generate Production Report
 */
const getProductionReport = async ({
  startDate,
  endDate,
  mesinId,
  shiftId,
}) => {
  const where = {};

  if (startDate || endDate) {
    where.production_date = {};
    if (startDate) where.production_date.gte = new Date(startDate);
    if (endDate) where.production_date.lte = new Date(endDate);
  }

  if (mesinId) where.mesin_id = Number(mesinId);
  if (shiftId) where.shift_id = Number(shiftId);

  const records = await prisma.produksiLog.findMany({
    where,
    include: {
      mesin: true,
      product: true,
      shift: true,
      operator: {
        select: { id: true, full_name: true },
      },
    },
    orderBy: { production_date: 'asc' },
  });

  const totalGood = records.reduce((acc, r) => acc + r.good_quantity, 0);
  const totalReject = records.reduce((acc, r) => acc + r.reject_quantity, 0);
  const totalQuantity = records.reduce((acc, r) => acc + r.total_quantity, 0);
  const rejectRate = totalQuantity > 0 ? round((totalReject / totalQuantity) * 100) : 0;

  return {
    summary: {
      total_records: records.length,
      total_quantity: totalQuantity,
      total_good: totalGood,
      total_reject: totalReject,
      reject_rate_percentage: rejectRate,
    },
    filter: { startDate, endDate, mesinId, shiftId },
    records,
  };
};

/**
 * Generate Downtime Report
 */
const getDowntimeReport = async ({
  startDate,
  endDate,
  mesinId,
  reasonId,
}) => {
  const where = {};

  if (startDate || endDate) {
    where.start_time = {};
    if (startDate) where.start_time.gte = new Date(startDate);
    if (endDate) where.start_time.lte = new Date(endDate);
  }

  if (mesinId) where.mesin_id = Number(mesinId);
  if (reasonId) where.reason_id = Number(reasonId);

  const records = await prisma.downtimeLog.findMany({
    where,
    include: {
      mesin: true,
      reason: true,
      shift: true,
      reporter: {
        select: { id: true, full_name: true },
      },
      resolver: {
        select: { id: true, full_name: true },
      },
    },
    orderBy: { start_time: 'asc' },
  });

  const totalIncidents = records.length;
  const totalDurationMinutes = records.reduce((acc, r) => acc + (r.duration_minutes || 0), 0);
  const avgDurationMinutes = totalIncidents > 0 ? round(totalDurationMinutes / totalIncidents) : 0;

  // Breakdown by downtime category (Pareto)
  const categoryMap = {};
  records.forEach((r) => {
    const cat = r.reason.category;
    if (!categoryMap[cat]) {
      categoryMap[cat] = { category: cat, count: 0, duration_minutes: 0 };
    }
    categoryMap[cat].count += 1;
    categoryMap[cat].duration_minutes += r.duration_minutes || 0;
  });

  const categoryBreakdown = Object.values(categoryMap).sort((a, b) => b.duration_minutes - a.duration_minutes);

  return {
    summary: {
      total_incidents: totalIncidents,
      total_duration_minutes: totalDurationMinutes,
      total_duration_hours: round(totalDurationMinutes / 60),
      average_duration_minutes: avgDurationMinutes,
    },
    category_breakdown: categoryBreakdown,
    filter: { startDate, endDate, mesinId, lineId, reasonId },
    records,
  };
};

/**
 * Generate OEE Report
 */
const getOEEReport = async ({
  startDate,
  endDate,
  mesinId,
}) => {
  // 1. Fetch machines to evaluate
  const mesinWhere = {};
  if (mesinId) mesinWhere.id = Number(mesinId);

  const machines = await prisma.mesin.findMany({
    where: mesinWhere,
  });

  const dateFilter = {};
  if (startDate) dateFilter.gte = new Date(startDate);
  if (endDate) dateFilter.lte = new Date(endDate);

  const hasDateFilter = startDate || endDate;

  // 2. Compute OEE for each machine
  const machineOEEResults = await Promise.all(
    machines.map(async (mesin) => {
      // Production logs for this machine
      const prodWhere = { mesin_id: mesin.id };
      if (hasDateFilter) prodWhere.production_date = dateFilter;

      const prodLogs = await prisma.produksiLog.findMany({
        where: prodWhere,
        include: { product: true, shift: true },
      });

      // Downtime logs for this machine
      const downWhere = { mesin_id: mesin.id, status: 'RESOLVED' };
      if (hasDateFilter) downWhere.start_time = dateFilter;

      const downLogs = await prisma.downtimeLog.findMany({
        where: downWhere,
      });

      const totalDowntimeMinutes = downLogs.reduce((acc, d) => acc + (d.duration_minutes || 0), 0);
      const totalGoodQuantity = prodLogs.reduce((acc, p) => acc + p.good_quantity, 0);
      const totalQuantity = prodLogs.reduce((acc, p) => acc + p.total_quantity, 0);

      // Planned production time: sum duration of unique shifts or 480 mins per production log
      // Unique shift dates
      const uniqueShiftDays = new Set(
        prodLogs.map((p) => `${p.production_date.toISOString().slice(0, 10)}_${p.shift_id}`)
      );
      const shiftCount = Math.max(1, uniqueShiftDays.size);
      const plannedTimeMinutes = shiftCount * 480; // Standard 8 hours per shift

      // Weighted average ideal cycle time based on product volume
      let totalCycleTimeSec = 0;
      prodLogs.forEach((p) => {
        const cycle = p.product?.cycle_time || 5; // default 5s if unset
        totalCycleTimeSec += cycle * p.total_quantity;
      });
      const avgCycleTimeSeconds = totalQuantity > 0 ? totalCycleTimeSec / totalQuantity : 5;

      const oeeMetrics = calculateOEE({
        plannedProductionMinutes: plannedTimeMinutes,
        downtimeMinutes: totalDowntimeMinutes,
        idealCycleTimeSeconds: avgCycleTimeSeconds,
        totalQuantity,
        goodQuantity: totalGoodQuantity,
      });

      return {
        mesin_id: mesin.id,
        mesin_code: mesin.code,
        mesin_name: mesin.name,
        metrics: oeeMetrics,
      };
    })
  );

  // Calculate fleet average OEE
  const validMachines = machineOEEResults.filter((m) => m.metrics.total_quantity > 0 || m.metrics.downtime_minutes > 0);
  const count = validMachines.length || 1;

  const fleetAverage = {
    availability: round(machineOEEResults.reduce((acc, m) => acc + m.metrics.availability, 0) / count),
    performance: round(machineOEEResults.reduce((acc, m) => acc + m.metrics.performance, 0) / count),
    quality: round(machineOEEResults.reduce((acc, m) => acc + m.metrics.quality, 0) / count),
    oee: round(machineOEEResults.reduce((acc, m) => acc + m.metrics.oee, 0) / count),
  };

  return {
    filter: { startDate, endDate, mesinId, lineId },
    fleet_average: fleetAverage,
    machines: machineOEEResults,
  };
};

/**
 * Dashboard Overview Data
 */
const getDashboardData = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    machineStatusCounts,
    todayProduction,
    todayTargets,
    todayDowntime,
    activeDowntimes,
    recentProductions,
  ] = await Promise.all([
    // 1. Machine statuses
    prisma.mesin.groupBy({
      by: ['status'],
      _count: { id: true },
    }),

    // 2. Today's production aggregation
    prisma.produksiLog.aggregate({
      where: {
        production_date: {
          gte: today,
          lt: tomorrow,
        },
      },
      _sum: {
        good_quantity: true,
        reject_quantity: true,
        total_quantity: true,
      },
    }),

    // 3. Today's target aggregation
    prisma.targetProduksi.aggregate({
      where: {
        target_date: {
          gte: today,
          lt: tomorrow,
        },
      },
      _sum: {
        target_quantity: true,
      },
    }),

    // 4. Today's downtime aggregation
    prisma.downtimeLog.aggregate({
      where: {
        start_time: {
          gte: today,
          lt: tomorrow,
        },
      },
      _sum: {
        duration_minutes: true,
      },
      _count: {
        id: true,
      },
    }),

    // 5. Active open downtimes
    prisma.downtimeLog.findMany({
      where: { status: 'OPEN' },
      include: {
        mesin: true,
        reason: true,
        reporter: { select: { full_name: true } },
      },
      orderBy: { start_time: 'desc' },
      take: 5,
    }),

    // 6. Recent production logs
    prisma.produksiLog.findMany({
      include: {
        mesin: { select: { name: true, code: true } },
        product: { select: { name: true, sku: true } },
        shift: { select: { name: true } },
        operator: { select: { full_name: true } },
      },
      orderBy: { created_at: 'desc' },
      take: 5,
    }),
  ]);

  // Format machine counts
  const statusMap = { RUNNING: 0, IDLE: 0, DOWNTIME: 0, MAINTENANCE: 0 };
  let totalMachines = 0;
  machineStatusCounts.forEach((s) => {
    statusMap[s.status] = s._count.id;
    totalMachines += s._count.id;
  });

  const totalGood = todayProduction._sum.good_quantity || 0;
  const totalReject = todayProduction._sum.reject_quantity || 0;
  const totalActual = todayProduction._sum.total_quantity || 0;
  const totalTarget = todayTargets._sum.target_quantity || 0;
  const targetAchievementPercentage = totalTarget > 0 ? round((totalGood / totalTarget) * 100) : 0;

  // Calculate today's rough OEE
  const downtimeMins = todayDowntime._sum.duration_minutes || 0;
  const plannedMins = totalMachines > 0 ? totalMachines * 480 : 480;
  const todayOEE = calculateOEE({
    plannedProductionMinutes: plannedMins,
    downtimeMinutes: downtimeMins,
    idealCycleTimeSeconds: 5,
    totalQuantity: totalActual,
    goodQuantity: totalGood,
  });

  return {
    machines: {
      total: totalMachines,
      by_status: statusMap,
    },
    production: {
      target_quantity: totalTarget,
      actual_quantity: totalActual,
      good_quantity: totalGood,
      reject_quantity: totalReject,
      achievement_percentage: targetAchievementPercentage,
      reject_percentage: totalActual > 0 ? round((totalReject / totalActual) * 100) : 0,
    },
    downtime: {
      total_incidents: todayDowntime._count.id || 0,
      total_duration_minutes: downtimeMins,
      active_incidents: activeDowntimes.length,
    },
    oee_today: todayOEE,
    active_downtimes: activeDowntimes,
    recent_productions: recentProductions,
  };
};

module.exports = {
  getProductionReport,
  getDowntimeReport,
  getOEEReport,
  getDashboardData,
};
