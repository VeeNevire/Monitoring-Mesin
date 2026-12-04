const { prisma } = require('../config/database');

const Notification = {
  findMany: (args) => prisma.notification.findMany(args),
  findUnique: (args) => prisma.notification.findUnique(args),
  findFirst: (args) => prisma.notification.findFirst(args),
  create: (args) => prisma.notification.create(args),
  update: (args) => prisma.notification.update(args),
  delete: (args) => prisma.notification.delete(args),
  count: (args) => prisma.notification.count(args),
};

module.exports = Notification;
