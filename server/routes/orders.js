/**
 * routes/orders.js — Read-Only Order Tracking Routes
 *
 * - GET /api/orders          — List authenticated user's orders
 * - GET /api/orders/:orderId — Get specific order owned by authenticated user
 */

'use strict';

const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.use(requireRole('customer', 'support', 'admin'));

router.get('/', orderController.listOrders);
router.get('/:orderId', orderController.getOrder);

module.exports = router;
