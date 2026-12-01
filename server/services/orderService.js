/**
 * services/orderService.js — Secure User-Scoped Order Lookup & Listing Service
 *
 * SECURITY:
 * - Every database query MUST include `userId` from the authenticated session.
 * - Never reveals whether an order ID belongs to a different user.
 * - Validates order ID format before querying MongoDB.
 */

'use strict';

const Order = require('../models/Order');

const ORDER_ID_PATTERN = /^[A-Z0-9-]{4,30}$/;

const VALID_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
];

/**
 * Validates and normalizes an Order ID string.
 * @param {string} rawOrderId
 * @returns {{ valid: boolean, normalized?: string, error?: string }}
 */
function validateOrderId(rawOrderId) {
  if (!rawOrderId || typeof rawOrderId !== 'string') {
    return {
      valid: false,
      error: 'Please provide a valid Order ID (for example, ORD-2024-001).',
    };
  }

  const normalized = rawOrderId.trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(normalized)) {
    return {
      valid: false,
      error: 'Invalid Order ID format. Expected alphanumeric characters and hyphens (e.g. ORD-2024-001).',
    };
  }

  return { valid: true, normalized };
}

/**
 * Formats an order document for API and AI tool responses.
 * @param {object} order
 * @returns {object}
 */
function formatOrderResponse(order) {
  return {
    orderId: order.orderId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    trackingNumber: order.trackingNumber || null,
    courier: order.courier || null,
    estimatedDelivery: order.estimatedDelivery || null,
    deliveredAt: order.deliveredAt || null,
    total: order.total,
    shippingAddress: order.shippingAddress || null,
    items: (order.items || []).map((item) => ({
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      price: item.price,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

/**
 * Lists orders belonging strictly to the authenticated user.
 *
 * @param {string|object} userId
 * @param {object} [options]
 * @param {string} [options.status]
 * @param {number} [options.page=1]
 * @param {number} [options.limit=20]
 */
async function listUserOrders(userId, { status, page = 1, limit = 20 } = {}) {
  if (!userId) {
    throw Object.assign(new Error('Authentication required.'), { statusCode: 401 });
  }

  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  const query = { userId };

  if (status) {
    const normalizedStatus = String(status).trim().toLowerCase();
    if (!VALID_ORDER_STATUSES.includes(normalizedStatus)) {
      throw Object.assign(
        new Error(`Invalid order status filter. Must be one of: ${VALID_ORDER_STATUSES.join(', ')}`),
        { statusCode: 400 }
      );
    }
    query.status = normalizedStatus;
  }

  const [orders, total] = await Promise.all([
    Order.find(query)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Order.countDocuments(query),
  ]);

  return {
    orders: orders.map(formatOrderResponse),
    total,
    page: safePage,
    pages: Math.ceil(total / safeLimit),
  };
}

/**
 * Looks up a single order strictly scoped to `{ orderId, userId }`.
 * Never reveals whether an order belongs to another user.
 *
 * @param {string} rawOrderId
 * @param {string|object} userId
 * @returns {Promise<{ found: boolean, invalidFormat?: boolean, error?: string, order?: object }>}
 */
async function getUserOrderByOrderId(rawOrderId, userId) {
  if (!userId) {
    return {
      found: false,
      unauthorized: true,
      error: 'Authentication required to access order details.',
    };
  }

  const check = validateOrderId(rawOrderId);
  if (!check.valid) {
    return {
      found: false,
      invalidFormat: true,
      error: check.error,
    };
  }

  // CRITICAL: Always scope by userId to prevent cross-user data leakage
  const order = await Order.findOne({ orderId: check.normalized, userId }).lean();
  if (!order) {
    return {
      found: false,
      error: `No order matching ${check.normalized} was found on your account.`,
    };
  }

  return {
    found: true,
    order: formatOrderResponse(order),
  };
}

module.exports = {
  ORDER_ID_PATTERN,
  VALID_ORDER_STATUSES,
  validateOrderId,
  formatOrderResponse,
  listUserOrders,
  getUserOrderByOrderId,
};
