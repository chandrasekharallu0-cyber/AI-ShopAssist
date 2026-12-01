/**
 * middleware/errorHandler.js — Global Express Error Handler
 *
 * Catches all errors passed via next(error).
 * Ensures stack traces and internal details are NEVER sent to the client.
 * Logs the full error server-side for debugging.
 */

'use strict';

/**
 * Global error handler middleware.
 * Must be registered LAST in the Express middleware chain.
 */
function errorHandler(err, req, res, next) {
  // Log full error server-side (but never expose to client)
  console.error('[Error Handler]', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : '[hidden in production]',
    path: req.path,
    method: req.method,
    userId: req.user ? req.user._id : 'unauthenticated',
  });

  // Malformed JSON payload from express.json
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
  }

  // Oversized request payload from express.json
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large.',
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: messages,
    });
  }

  // Mongoose duplicate key error (e.g., duplicate email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
    });
  }

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format.',
    });
  }

  // JWT errors (should be caught by auth middleware, but catch here too)
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token.',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired. Please log in again.',
    });
  }

  // Default: use the error's status code or fall back to 500
  const statusCode = err.statusCode || err.status || 500;

  // For 5xx errors, never expose internal message to client
  if (statusCode >= 500) {
    return res.status(500).json({
      success: false,
      message: 'An internal server error occurred. Please try again later.',
    });
  }

  // For 4xx errors, the message is safe to send
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'An error occurred.',
  });
}

/**
 * Creates an error with a custom HTTP status code.
 * Usage: throw createError(404, 'Order not found');
 */
function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

module.exports = errorHandler;
module.exports.createError = createError;
