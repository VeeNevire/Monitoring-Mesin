const { prisma } = require('../config/database');

const DowntimeReason = {
  findMany: (args) => prisma.downtimeReason.findMany(args),
  findUnique: (args) => prisma.downtimeReason.findUnique(args),
  findFirst: (args) => prisma.downtimeReason.findFirst(args),
  create: (args) => prisma.downtimeReason.create(args),
  update: (args) => prisma.downtimeReason.update(args),
  delete: (args) => prisma.downtimeReason.delete(args),
  count: (args) => prisma.downtimeReason.count(args),
};

module.exports = DowntimeReason;
