const { prisma } = require('../config/database');

const MaintenanceLog = {
  findMany: (args) => prisma.maintenanceLog.findMany(args),
  findUnique: (args) => prisma.maintenanceLog.findUnique(args),
  findFirst: (args) => prisma.maintenanceLog.findFirst(args),
  create: (args) => prisma.maintenanceLog.create(args),
  update: (args) => prisma.maintenanceLog.update(args),
  delete: (args) => prisma.maintenanceLog.delete(args),
  count: (args) => prisma.maintenanceLog.count(args),
};

module.exports = MaintenanceLog;
