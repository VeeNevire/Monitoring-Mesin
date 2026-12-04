const { prisma } = require('../config/database');

const ProduksiLog = {
  findMany: (args) => prisma.produksiLog.findMany(args),
  findUnique: (args) => prisma.produksiLog.findUnique(args),
  findFirst: (args) => prisma.produksiLog.findFirst(args),
  create: (args) => prisma.produksiLog.create(args),
  update: (args) => prisma.produksiLog.update(args),
  delete: (args) => prisma.produksiLog.delete(args),
  count: (args) => prisma.produksiLog.count(args),
  aggregate: (args) => prisma.produksiLog.aggregate(args),
};

module.exports = ProduksiLog;
