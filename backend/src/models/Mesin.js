const { prisma } = require('../config/database');

const Mesin = {
  findMany: (args) => prisma.mesin.findMany(args),
  findUnique: (args) => prisma.mesin.findUnique(args),
  findFirst: (args) => prisma.mesin.findFirst(args),
  create: (args) => prisma.mesin.create(args),
  update: (args) => prisma.mesin.update(args),
  delete: (args) => prisma.mesin.delete(args),
  count: (args) => prisma.mesin.count(args),
  groupBy: (args) => prisma.mesin.groupBy(args),
};

module.exports = Mesin;
