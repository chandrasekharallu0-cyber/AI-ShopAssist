/**
 * tests/phase5.test.js — Phase 5 Order Tracking & Authorization Tests
 *
 * Uses Node.js built-in test runner (`node --test tests`)
 */

'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const Order = require('../models/Order');
const orderService = require('../services/orderService');
const orderController = require('../controllers/orderController');
const getOrderStatus = require('../tools/getOrderStatus');
const { executeTool } = require('../tools/toolExecutor');
const { requireAuth } = require('../middleware/auth');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Phase 5: Order Tracking, Authorization & User Isolation', () => {
  const originalFindOne = Order.findOne;
  const originalFind = Order.find;
  const originalCount = Order.countDocuments;

  afterEach(() => {
    Order.findOne = originalFindOne;
    Order.find = originalFind;
    Order.countDocuments = originalCount;
  });

  it('allows customer to view their own order with full tracking info', async () => {
    let capturedQuery = null;
    Order.findOne = (query) => {
      capturedQuery = query;
      return {
        lean: async () => ({
          orderId: 'ORD-2024-001',
          userId: 'customer-1',
          status: 'shipped',
          paymentStatus: 'paid',
          trackingNumber: 'DLV-88492011',
          courier: 'Delhivery',
          estimatedDelivery: new Date('2026-12-01T00:00:00Z'),
          total: 3999,
          items: [{ name: 'SoundCore Pulse Wireless Headphones', sku: 'AUD-WLH-001', quantity: 1, price: 3999 }],
        }),
      };
    };

    const req = { params: { orderId: 'ord-2024-001' }, user: { _id: 'customer-1' } };
    const res = createMockRes();
    await orderController.getOrder(req, res, (e) => { throw e; });

    assert.deepEqual(capturedQuery, { orderId: 'ORD-2024-001', userId: 'customer-1' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.order.orderId, 'ORD-2024-001');
    assert.equal(res.body.order.status, 'shipped');
    assert.equal(res.body.order.trackingNumber, 'DLV-88492011');
    assert.equal(res.body.order.courier, 'Delhivery');
  });

  it('denies cross-customer order access without leaking existence (404)', async () => {
    let capturedQuery = null;
    Order.findOne = (query) => {
      capturedQuery = query;
      // DB returns null because query includes userId: 'customer-1' while order belongs to 'customer-2'
      return { lean: async () => null };
    };

    const req = { params: { orderId: 'ORD-2024-007' }, user: { _id: 'customer-1' } };
    const res = createMockRes();
    await orderController.getOrder(req, res, (e) => { throw e; });

    assert.deepEqual(capturedQuery, { orderId: 'ORD-2024-007', userId: 'customer-1' });
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.success, false);
    assert.doesNotMatch(res.body.message, /belongs to another/i);
  });

  it('returns 400 on invalid order ID format without querying MongoDB', async () => {
    let dbCalled = false;
    Order.findOne = () => {
      dbCalled = true;
      return { lean: async () => null };
    };

    const req = { params: { orderId: 'invalid$order!' }, user: { _id: 'customer-1' } };
    const res = createMockRes();
    await orderController.getOrder(req, res, (e) => { throw e; });

    assert.equal(dbCalled, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });

  it('rejects unauthenticated access to order routes with 401', async () => {
    const req = { cookies: {}, headers: {} };
    const res = createMockRes();
    let nextCalled = false;
    await requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);
  });

  it('lists only authenticated user orders and validates status filter', async () => {
    let capturedQuery = null;
    Order.find = (q) => {
      capturedQuery = q;
      return {
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: async () => [
                {
                  orderId: 'ORD-2024-001',
                  status: 'shipped',
                  paymentStatus: 'paid',
                  total: 3999,
                  items: [],
                },
              ],
            }),
          }),
        }),
      };
    };
    Order.countDocuments = async () => 1;

    const req = { query: { status: 'shipped' }, user: { _id: 'customer-1' } };
    const res = createMockRes();
    await orderController.listOrders(req, res, (e) => { throw e; });

    assert.deepEqual(capturedQuery, { userId: 'customer-1', status: 'shipped' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.count, 1);

    // Invalid status filter throws 400
    let caught = null;
    await orderController.listOrders(
      { query: { status: 'hacked_status' }, user: { _id: 'customer-1' } },
      createMockRes(),
      (err) => { caught = err; }
    );
    assert.equal(caught.statusCode, 400);
  });

  it('agent getOrderStatus tool enforces server-side userId even if model passes extra args', async () => {
    let capturedQuery = null;
    Order.findOne = (query) => {
      capturedQuery = query;
      return { lean: async () => null };
    };

    // Simulate model attempting to pass userId: 'customer-2' in args
    const result = await executeTool(
      'getOrderStatus',
      { orderId: 'ORD-2024-007', userId: 'customer-2' },
      { userId: 'customer-1', conversationId: 'conv-1' }
    );

    assert.deepEqual(capturedQuery, { orderId: 'ORD-2024-007', userId: 'customer-1' });
    assert.equal(result.found, false);
    assert.equal(result.requiresEscalation, true);

    // Unauthenticated tool call
    const unauth = await getOrderStatus({ orderId: 'ORD-2024-001' }, {});
    assert.equal(unauth.authorized, false);
    assert.equal(unauth.requiresEscalation, true);
  });
});
