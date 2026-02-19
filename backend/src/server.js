require('dotenv').config(); // Load environment variables first

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');

const { connectDB } = require('./config/database');
const logger = require('./config/logger');
const { errorHandler } = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// Import routes
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const categoryRoutes = require('./routes/categoryRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());

// CORS configuration - Allow mobile app connections
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    // Allow localhost and any IP address for development
    if (origin.includes('localhost') || origin.includes('192.168.') || origin.includes('10.0.2.2')) {
      return callback(null, true);
    }

    // Allow Expo development
    if (origin.includes('expo.io') || origin.includes('expo.dev')) {
      return callback(null, true);
    }

    callback(null, true); // Allow all origins in development
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests, please try again later.'
  }
});
app.use('/api/v1', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Budget Buddy API',
    version: '1.0.0'
  });
});

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Budget Buddy API Server',
    status: 'Running',
    endpoints: {
      health: '/health',
      auth: '/api/v1/auth/*',
      transactions: '/api/v1/transactions/*',
      categories: '/api/v1/categories/*'
    },
    documentation: 'See README.md for API documentation'
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/categories', categoryRoutes);

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Start server
async function startServer() {
  try {
    // Connect to database
    await connectDB();
    logger.info('✅ Database connected');

    // Sync models in development with proper order
    if (process.env.NODE_ENV === 'development') {
      const { sequelize, User, Category, Transaction } = require('./models');

      // Sync models individually in correct order
      logger.info('Syncing database models...');

      // 1. First create Users table (no dependencies)
      await User.sync({ alter: true });
      logger.info('✔ Users table ready');

      // 2. Then create Categories table (depends on Users)
      await Category.sync({ alter: true });
      logger.info('✔ Categories table ready');

      // 3. Finally create Transactions table (depends on both Users and Categories)
      await Transaction.sync({ alter: true });
      logger.info('✔ Transactions table ready');

      logger.info('✔ All database models synchronized');
    }

    // Start server
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
      logger.info(`API: http://localhost:${PORT}/api/v1`);
      if (process.env.NODE_ENV === 'development') {
        logger.info(`Mobile API: http://192.168.1.68:${PORT}/api/v1`);
      }
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer();

module.exports = app;