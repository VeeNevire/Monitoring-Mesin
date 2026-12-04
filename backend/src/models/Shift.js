const { prisma } = require('../config/database');

const Shift = {
  findMany: (args) => prisma.shift.findMany(args),
  findUnique: (args) => prisma.shift.findUnique(args),
  findFirst: (args) => prisma.shift.findFirst(args),
  create: (args) => prisma.shift.create(args),
  update: (args) => prisma.shift.update(args),
  delete: (args) => prisma.shift.delete(args),
  count: (args) => prisma.shift.count(args),
};

module.exports = Shift;
