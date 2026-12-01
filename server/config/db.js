/**
 * config/db.js — MongoDB Atlas Connection
 *
 * Uses Mongoose to connect to MongoDB Atlas.
 * Implements retry logic and connection event logging.
 * Never logs the full connection string (contains credentials).
 */

'use strict';

const mongoose = require('mongoose');
const dns = require('dns');

/**
 * Connects to MongoDB Atlas using the MONGODB_URI environment variable.
 * Falls back to public DNS (8.8.8.8 / 1.1.1.1) if local DNS refuses SRV queries.
 * Throws if MONGODB_URI is not set.
 * @returns {Promise<void>}
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      '[DB] MONGODB_URI environment variable is not set. ' +
      'Copy .env.example to server/.env and fill in your Atlas connection string.'
    );
  }

  // Redact credentials from logs
  const safeUri = uri.replace(/:\/\/[^@]+@/, '://<credentials>@');
  const connectOptions = {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  };

  try {
    console.log('[DB] Connecting to MongoDB Atlas...');
    console.log(`[DB] Host: ${safeUri}`);
    await mongoose.connect(uri, connectOptions);
  } catch (error) {
    if (
      uri.startsWith('mongodb+srv://') &&
      (error.message.includes('querySrv') || error.message.includes('queryTxt'))
    ) {
      console.warn('[DB] ⚠️  Local DNS refused SRV lookup; retrying with public DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      try {
        await mongoose.connect(uri, connectOptions);
      } catch (retryError) {
        console.error('[DB] ❌ MongoDB connection failed:', retryError.message);
        throw retryError;
      }
    } else {
      console.error('[DB] ❌ MongoDB connection failed:', error.message);
      throw error;
    }
  }

  console.log('[DB] ✅ MongoDB Atlas connected successfully');
  console.log(`[DB] Database: ${mongoose.connection.db.databaseName}`);
}

// ─── Connection Event Handlers ────────────────────────────────────────────────

mongoose.connection.on('disconnected', () => {
  console.warn('[DB] ⚠️  MongoDB disconnected. Mongoose will retry automatically.');
});

mongoose.connection.on('reconnected', () => {
  console.log('[DB] ✅ MongoDB reconnected');
});

mongoose.connection.on('error', (err) => {
  // Log error but do not expose the full error to avoid leaking connection info
  console.error('[DB] Connection error:', err.message);
});

// Graceful shutdown — close DB connection when process exits
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('[DB] MongoDB connection closed on SIGINT');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await mongoose.connection.close();
  console.log('[DB] MongoDB connection closed on SIGTERM');
  process.exit(0);
});

module.exports = connectDB;
