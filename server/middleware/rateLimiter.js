/**
 * middleware/rateLimiter.js — Express Rate Limiting
 *
 * Two limiters:
 * 1. global — 100 requests per 15 minutes per IP (all /api/* routes)
 * 2. chat   — 20 requests per minute per IP (chat route only)
 * 3. auth   — 10 requests per 15 minutes per IP (auth routes)
 */

'use strict';

const rateLimit = require('express-rate-limit');

/**
 * Standard error response for rate limit exceeded.
 */
const rateLimitHandler = (req, res) => {
  res.status(429).json({
    success: false,
    message: 'Too many requests. Please wait a moment and try again.',
    retryAfter: Math.ceil(req.rateLimit.resetTime / 1000),
  });
};

/**
 * Global limiter: applies to all /api/* routes.
 * Protects against broad API abuse.
 */
const global = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  skip: (req) => {
    // Skip health check from rate limiting
    return req.path === '/health';
  },
});

/**
 * Chat-specific limiter: stricter for /api/chat.
 * AI calls are expensive; prevent runaway usage.
 */
const chat = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/**
 * Auth limiter: prevents brute force on login/register.
 */
const auth = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many authentication attempts. Please wait 15 minutes.',
    });
  },
});

/**
 * Ticket creation limiter: prevents ticket spam.
 */
const tickets = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

module.exports = { global, chat, auth, tickets };
