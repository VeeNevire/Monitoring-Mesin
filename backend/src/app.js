const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const errorMiddleware = require('./middleware/errorMiddleware');
const { errorResponse, successResponse } = require('./utils/response');

// Import routes
const authRoutes = require('./routes/authRoutes');
const mesinRoutes = require('./routes/mesinRoutes');
const produksiRoutes = require('./routes/produksiRoutes');
const downtimeRoutes = require('./routes/downtimeRoutes');
const targetRoutes = require('./routes/targetRoutes');
const laporanRoutes = require('./routes/laporanRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const masterRoutes = require('./routes/masterRoutes');

const app = express();

// Security HTTP headers
app.use(helmet());

// CORS configuration
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions));

// HTTP Request Logger
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check API
app.get('/api/health', (req, res) => {
  return successResponse(res, 'Production Monitoring System API is healthy', {
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/mesin', mesinRoutes);
app.use('/api/produksi', produksiRoutes);
app.use('/api/downtime', downtimeRoutes);
app.use('/api/targets', targetRoutes);
app.use('/api/reports', laporanRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', masterRoutes);

// 404 Handler
app.use((req, res) => {
  return errorResponse(res, `Route ${req.method} ${req.originalUrl} not found`, null, 404);
});

// Global Error Middleware
app.use(errorMiddleware);

module.exports = app;
