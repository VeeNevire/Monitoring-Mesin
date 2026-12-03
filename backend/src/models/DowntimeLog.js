const { prisma } = require('../config/database');

const DowntimeLog = {
  findMany: (args) => prisma.downtimeLog.findMany(args),
  findUnique: (args) => prisma.downtimeLog.findUnique(args),
  findFirst: (args) => prisma.downtimeLog.findFirst(args),
  create: (args) => prisma.downtimeLog.create(args),
  update: (args) => prisma.downtimeLog.update(args),
  delete: (args) => prisma.downtimeLog.delete(args),
  count: (args) => prisma.downtimeLog.count(args),
  aggregate: (args) => prisma.downtimeLog.aggregate(args),
};

module.exports = DowntimeLog;
