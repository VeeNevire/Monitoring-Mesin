const { prisma } = require('../config/database');

const User = {
  findMany: (args) => prisma.user.findMany(args),
  findUnique: (args) => prisma.user.findUnique(args),
  findFirst: (args) => prisma.user.findFirst(args),
  create: (args) => prisma.user.create(args),
  update: (args) => prisma.user.update(args),
  delete: (args) => prisma.user.delete(args),
  count: (args) => prisma.user.count(args),
};

module.exports = User;
