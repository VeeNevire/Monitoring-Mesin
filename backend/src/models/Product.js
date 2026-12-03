const { prisma } = require('../config/database');

const Product = {
  findMany: (args) => prisma.product.findMany(args),
  findUnique: (args) => prisma.product.findUnique(args),
  findFirst: (args) => prisma.product.findFirst(args),
  create: (args) => prisma.product.create(args),
  update: (args) => prisma.product.update(args),
  delete: (args) => prisma.product.delete(args),
  count: (args) => prisma.product.count(args),
};

module.exports = Product;
