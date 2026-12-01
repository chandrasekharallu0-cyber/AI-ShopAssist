/**
 * middleware/auth.js — JWT Authentication Middleware
 *
 * Verifies the JWT token from either:
 * 1. HTTP-only cookie (preferred, secure)
 * 2. Authorization: Bearer <token> header (fallback for API clients)
 *
 * Sets req.user = { _id, email, role } on success.
 * Returns 401 on missing/invalid/expired token.
 */

'use strict';

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Middleware: requires a valid JWT. Used on all protected routes.
 */
async function requireAuth(req, res, next) {
  try {
    let token = null;

    // 1. Try HTTP-only cookie first (most secure)
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // 2. Fall back to Authorization header
    if (!token && req.headers.authorization) {
      const parts = req.headers.authorization.split(' ');
      if (parts.length === 2 && parts[0] === 'Bearer') {
        token = parts[1];
      }
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    // Verify the token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Your session has expired. Please log in again.',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
      });
    }

    // Fetch the user from DB (confirms user still exists and is not deleted)
    const user = await User.findById(decoded.id).select('-passwordHash').lean();
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Please log in again.',
      });
    }

    // Attach user to request object for downstream use
    req.user = user;
    next();
  } catch (error) {
    // Don't expose internal errors
    console.error('[Auth Middleware] Unexpected error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Authentication error. Please try again.',
    });
  }
}

/**
 * Middleware factory: requires a specific role (or array of roles).
 * Must be used AFTER requireAuth.
 *
 * @param {string|string[]} roles - Required role(s)
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }

    next();
  };
}

module.exports = { requireAuth, requireRole };
