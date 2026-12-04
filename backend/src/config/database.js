const { PrismaClient } = require('@prisma/client');

/**
 * Build Database URL dynamically from individual DB variables or DATABASE_URL
 */
const getDatabaseUrl = () => {
  // 1. If DATABASE_URL is already an explicit valid URL without unexpanded variables, use it directly
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('${')) {
    return process.env.DATABASE_URL;
  }

  const connection = process.env.DB_CONNECTION || 'mysql';
  const user = process.env.DB_USER || process.env.DB_USERNAME || 'root';
  const rawPassword = process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '';
  const password = rawPassword ? encodeURIComponent(rawPassword) : '';
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = process.env.DB_PORT || 3306;
  const dbName = process.env.DB_NAME || process.env.DB_DATABASE || 'production_monitoring';
  const socket = process.env.DB_SOCKET || '';

  const authPart = password ? `${user}:${password}` : user;
  let url = `${connection}://${authPart}@${host}:${port}/${dbName}`;

  if (socket) {
    url += `?socket=${encodeURIComponent(socket)}`;
  }

  return url;
};

const databaseUrl = getDatabaseUrl();
process.env.DATABASE_URL = databaseUrl;

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl,
    },
  },
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log('✅ MySQL connected successfully via Prisma');
    console.log(`🔌 Database: ${process.env.DB_NAME || process.env.DB_DATABASE || 'production_monitoring'} on ${process.env.DB_HOST || '127.0.0.1'}`);
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

module.exports = {
  prisma,
  connectDB,
  getDatabaseUrl,
};
