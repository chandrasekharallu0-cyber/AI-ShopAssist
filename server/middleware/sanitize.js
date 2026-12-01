/**
 * middleware/sanitize.js — Recursive NoSQL & Prototype Pollution Sanitizer
 *
 * Strips keys starting with '$' (MongoDB operators like $where, $gt, $ne)
 * and dangerous prototype keys ('__proto__', 'constructor', 'prototype')
 * from req.body, req.query, and req.params.
 */

'use strict';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively sanitizes an object or array in-place/copy.
 * @param {*} value
 * @returns {*}
 */
function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || FORBIDDEN_KEYS.has(key)) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }

  return value;
}

/**
 * Express middleware that sanitizes req.body, req.query, and req.params.
 */
function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

module.exports = { sanitizeInput, sanitizeValue };
