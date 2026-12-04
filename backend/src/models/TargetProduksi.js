const { prisma } = require('../config/database');

const TargetProduksi = {
  findMany: (args) => prisma.targetProduksi.findMany(args),
  findUnique: (args) => prisma.targetProduksi.findUnique(args),
  findFirst: (args) => prisma.targetProduksi.findFirst(args),
  create: (args) => prisma.targetProduksi.create(args),
  update: (args) => prisma.targetProduksi.update(args),
  delete: (args) => prisma.targetProduksi.delete(args),
  count: (args) => prisma.targetProduksi.count(args),
  aggregate: (args) => prisma.targetProduksi.aggregate(args),
};

module.exports = TargetProduksi;
