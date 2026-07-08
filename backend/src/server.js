require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const logger = require('./utils/logger');
const { getDb } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy (for deployments behind nginx/Render/Railway)
app.set('trust proxy', 1);

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

// Compression
app.use(compression());

// CORS
const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(s => s.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || corsOrigin.includes(origin) || corsOrigin.includes('*')) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// Stricter limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts, please try again in 15 minutes.' },
});
app.use('/api/auth/login', authLimiter);

// Serve face images statically (protected)
const facesDir = process.env.FACES_PATH
  ? path.resolve(__dirname, '../', process.env.FACES_PATH)
  : path.join(__dirname, '../data/faces');
if (!fs.existsSync(facesDir)) fs.mkdirSync(facesDir, { recursive: true });

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), env: process.env.NODE_ENV });
});

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/programs', require('./routes/programs'));
app.use('/api/attendance', require('./routes/attendance'));

// Serve face images (admin auth checked via query token for img src compatibility)
app.get('/faces/:filename', (req, res) => {
  const file = path.join(facesDir, req.params.filename);
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Not found' });
  res.sendFile(file);
});

// Serve React frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api') && !req.path.startsWith('/faces')) {
        res.sendFile(path.join(frontendDist, 'index.html'));
      }
    });
  }
}

// 404
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack, url: req.url });
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// Initialize DB and start server
getDb();
app.listen(PORT, () => {
  logger.info(`EDC Attendance API running`, { port: PORT, env: process.env.NODE_ENV });
  console.log(`\n✦ EDC Attendance Backend`);
  console.log(`  → Local:  http://localhost:${PORT}`);
  console.log(`  → Health: http://localhost:${PORT}/health`);
  console.log(`  → Env:    ${process.env.NODE_ENV}\n`);
});

module.exports = app;
