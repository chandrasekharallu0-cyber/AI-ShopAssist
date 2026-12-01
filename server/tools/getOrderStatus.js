/**
 * tools/getOrderStatus.js — Secure User-Scoped Order Lookup Tool
 *
 * Delegates to services/orderService.js so REST API and AI agent share
 * identical validation and strict `{ orderId, userId }` isolation.
 */

'use strict';

const { getUserOrderByOrderId } = require('../services/orderService');

/**
 * Looks up an order owned by the authenticated user.
 * @param {object} args
 * @param {string} args.orderId
 * @param {object} context
 * @param {string|object} context.userId
 */
async function getOrderStatus({ orderId }, { userId }) {
  const result = await getUserOrderByOrderId(orderId, userId);

  if (result.unauthorized) {
    return {
      found: false,
      authorized: false,
      requiresEscalation: true,
      message: result.error,
    };
  }

  if (result.invalidFormat) {
    return {
      found: false,
      needsClarification: true,
      message: result.error,
    };
  }

  if (!result.found) {
    return {
      found: false,
      requiresEscalation: true,
      message: `${result.error} Please verify the ID or escalate to human support.`,
    };
  }

  return {
    found: true,
    order: result.order,
  };
}

module.exports = getOrderStatus;
