const { prisma } = require('../config/database');

const ActivityLog = {
  findMany: (args) => prisma.activityLog.findMany(args),
  findUnique: (args) => prisma.activityLog.findUnique(args),
  findFirst: (args) => prisma.activityLog.findFirst(args),
  create: (args) => prisma.activityLog.create(args),
  update: (args) => prisma.activityLog.update(args),
  delete: (args) => prisma.activityLog.delete(args),
  count: (args) => prisma.activityLog.count(args),
};

module.exports = ActivityLog;
