/**
 * controllers/orderController.js — Read-Only User-Scoped Order Controller
 *
 * Endpoints:
 * - GET /api/orders          — List authenticated user's orders
 * - GET /api/orders/:orderId — Get specific order owned by authenticated user
 */

'use strict';

const orderService = require('../services/orderService');

/**
 * GET /api/orders
 */
async function listOrders(req, res, next) {
  try {
    const { status, page, limit } = req.query;
    const result = await orderService.listUserOrders(req.user._id, {
      status,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      count: result.orders.length,
      total: result.total,
      page: result.page,
      pages: result.pages,
      orders: result.orders,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/orders/:orderId
 */
async function getOrder(req, res, next) {
  try {
    const { orderId } = req.params;
    const result = await orderService.getUserOrderByOrderId(orderId, req.user._id);

    if (result.invalidFormat) {
      return res.status(400).json({
        success: false,
        message: result.error,
      });
    }

    if (!result.found) {
      // Do not reveal whether the order belongs to another user
      return res.status(404).json({
        success: false,
        message: result.error,
      });
    }

    return res.status(200).json({
      success: true,
      order: result.order,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listOrders,
  getOrder,
};
