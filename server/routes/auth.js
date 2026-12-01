/**
 * routes/auth.js — Authentication Routes
 *
 * - POST /api/auth/register — Create customer account (rate-limited + validated)
 * - POST /api/auth/login    — Sign in and set HTTP-only JWT cookie (rate-limited + validated)
 * - POST /api/auth/logout   — Clear JWT cookie
 * - GET  /api/auth/me       — Get current authenticated user
 */

'use strict';

const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { auth: authRateLimiter } = require('../middleware/rateLimiter');
const { validate, schemas } = require('../middleware/validateRequest');

router.post(
  '/register',
  authRateLimiter,
  validate(schemas.register),
  authController.register
);

router.post(
  '/login',
  authRateLimiter,
  validate(schemas.login),
  authController.login
);

router.post('/logout', authController.logout);

router.get('/me', requireAuth, authController.getMe);

module.exports = router;
