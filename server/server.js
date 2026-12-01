/**
 * server.js — ShopAssist AI Express Application Entry Point
 *
 * Responsibilities:
 * - Configure Express middleware stack
 * - Register API routes
 * - Attach Socket.IO for real-time human-agent chat
 * - Connect to MongoDB Atlas
 * - Start the HTTP server
 */

'use strict';

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');

// Load environment variables first
require('dotenv').config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const rateLimiter = require('./middleware/rateLimiter');
const { sanitizeInput } = require('./middleware/sanitize');

// Route imports
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const orderRoutes = require('./routes/orders');
const productRoutes = require('./routes/products');
const knowledgeRoutes = require('./routes/knowledge');
const ticketRoutes = require('./routes/tickets');
const adminRoutes = require('./routes/admin');

const app = express();
if (process.env.NODE_ENV === 'production') {
  // Trust first reverse proxy (Render/Railway/Nginx) for rate limiting & secure cookies
  app.set('trust proxy', 1);
}
const httpServer = http.createServer(app);
httpServer.requestTimeout = 30000;
httpServer.headersTimeout = 35000;

// ─── Socket.IO Setup ──────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Attach io to app so routes/services can access it
app.set('io', io);

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy:
      process.env.NODE_ENV === 'production'
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              imgSrc: ["'self'", 'data:'],
              connectSrc: ["'self'", 'ws:', 'wss:'],
            },
          }
        : false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true, // Required for HTTP-only cookie JWT
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Body Parsing & Input Sanitization ────────────────────────────────────────
app.use(express.json({ limit: '10kb' })); // Limit request body size
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(sanitizeInput);

// ─── Global Rate Limiter ──────────────────────────────────────────────────────
app.use('/api/', rateLimiter.global);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ShopAssist AI',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/admin', adminRoutes);

// ─── Serve React Frontend in Production ───────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientBuildPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Socket.IO Events ─────────────────────────────────────────────────────────
const socketService = require('./services/socketService');
socketService.initialize(io);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT, 10) || 5000;

async function startServer() {
  try {
    // Connect to MongoDB first
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log('═══════════════════════════════════════════');
      console.log(`  ShopAssist AI Server`);
      console.log(`  Port    : ${PORT}`);
      console.log(`  Env     : ${process.env.NODE_ENV || 'development'}`);
      console.log(`  Health  : http://localhost:${PORT}/api/health`);
      console.log('═══════════════════════════════════════════');
    });
  } catch (error) {
    console.error('[Server] Fatal startup error:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, httpServer, io, startServer };
