/**
 * tests/phase6.test.js — Phase 6 Escalation Engine & Support Ticket System Tests
 *
 * Uses Node.js built-in test runner (`node --test tests`)
 */

'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const {
  evaluateEscalation,
  evaluatePostToolEscalation,
} = require('../services/escalationEngine');
const ticketService = require('../services/ticketService');
const ticketController = require('../controllers/ticketController');
const adminController = require('../controllers/adminController');
const { requireRole } = require('../middleware/auth');
const SupportTicket = require('../models/SupportTicket');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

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

describe('Phase 6: Deterministic Escalation Engine', () => {
  it('triggers escalation for all high-risk categories and repeated failures', () => {
    assert.equal(evaluateEscalation('Please connect me to a human agent').category, 'user_requested');
    assert.equal(evaluateEscalation('My payment failed and I was charged twice').category, 'payment_failure');
    assert.equal(evaluateEscalation('The headphones arrived damaged and cracked').category, 'damaged_product');
    assert.equal(evaluateEscalation('I demand a refund for this order').category, 'refund_dispute');
    assert.equal(evaluateEscalation('My order never arrived and is lost in transit').category, 'missing_order');
    assert.equal(evaluateEscalation('I will file a consumer court lawsuit for fraud').category, 'sensitive_complaint');
    assert.equal(
      evaluateEscalation('hello', { metadata: { failedAttempts: 3 } }).category,
      'repeated_failure'
    );
    assert.equal(
      evaluateEscalation('hello', { status: 'escalated' }).category,
      'already_escalated'
    );
  });

  it('does NOT escalate normal product, policy, or order status questions', () => {
    assert.equal(evaluateEscalation('What wireless headphones do you sell?').escalate, false);
    assert.equal(evaluateEscalation('What is your return policy window?').escalate, false);
    assert.equal(evaluateEscalation('Where is my order ORD-2024-001?').escalate, false);
    assert.equal(evaluateEscalation('Do you offer free shipping?').escalate, false);
  });

  it('detects post-tool escalation triggers for unverified/unauthorized orders', () => {
    const res = evaluatePostToolEscalation('getOrderStatus', {
      found: false,
      requiresEscalation: true,
      message: 'No order found on your account.',
    });
    assert.equal(res.escalate, true);
    assert.equal(res.category, 'missing_order');
  });
});

describe('Phase 6: Ticket Creation, Duplicate Prevention & Failure Handling', () => {
  const originals = {};

  beforeEach(() => {
    originals.convFindOne = Conversation.findOne;
    originals.convUpdate = Conversation.findOneAndUpdate;
    originals.ticketFindOne = SupportTicket.findOne;
    originals.ticketCreate = SupportTicket.create;
    originals.msgFind = Message.find;
  });

  afterEach(() => {
    Conversation.findOne = originals.convFindOne;
    Conversation.findOneAndUpdate = originals.convUpdate;
    SupportTicket.findOne = originals.ticketFindOne;
    SupportTicket.create = originals.ticketCreate;
    Message.find = originals.msgFind;
  });

  it('prevents duplicate tickets when an open ticket already exists for the conversation', async () => {
    Conversation.findOne = async () => ({ _id: 'conv-1', userId: 'u1', supportTicketId: null });
    SupportTicket.findOne = () => ({
      lean: async () => ({
        ticketId: 'TKT-20261129-AAAA',
        status: 'open',
        priority: 'high',
        escalationCategory: 'refund_dispute',
      }),
    });

    let createCalled = false;
    SupportTicket.create = async () => {
      createCalled = true;
      return {};
    };

    const res = await ticketService.createTicket({
      userId: 'u1',
      conversationId: 'conv-1',
      escalationReason: 'Refund requested',
      escalationCategory: 'refund_dispute',
    });

    assert.equal(createCalled, false);
    assert.equal(res.created, true);
    assert.equal(res.alreadyExisted, true);
    assert.equal(res.ticketId, 'TKT-20261129-AAAA');
  });

  it('handles ticket creation DB failures safely without claiming success', async () => {
    Conversation.findOne = async () => ({ _id: 'conv-1', userId: 'u1', supportTicketId: null });
    SupportTicket.findOne = () => ({ lean: async () => null });
    Message.find = () => ({
      sort: () => ({ limit: () => ({ lean: async () => [] }) }),
    });
    SupportTicket.create = async () => {
      throw new Error('MongoDB write failure');
    };

    const req = {
      body: {
        conversationId: '507f1f77bcf86cd799439011',
        escalationReason: 'Customer reported damaged item',
        escalationCategory: 'damaged_product',
      },
      user: { _id: 'u1' },
    };
    const res = createMockRes();
    await ticketController.createTicket(req, res, (e) => { throw e; });

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
  });
});

describe('Phase 6: Customer Isolation, Staff Updates, Transitions & Admin RBAC', () => {
  const originals = {};

  beforeEach(() => {
    originals.ticketFindOne = SupportTicket.findOne;
    originals.ticketFind = SupportTicket.find;
    originals.convFindByIdAndUpdate = Conversation.findByIdAndUpdate;
  });

  afterEach(() => {
    SupportTicket.findOne = originals.ticketFindOne;
    SupportTicket.find = originals.ticketFind;
    Conversation.findByIdAndUpdate = originals.convFindByIdAndUpdate;
  });

  it('enforces customer ticket ownership and cross-customer isolation', async () => {
    let capturedFilter = null;
    SupportTicket.findOne = async (filter) => {
      capturedFilter = filter;
      return null;
    };

    const req = { params: { id: 'TKT-20261129-9999' }, user: { _id: 'customer-1', role: 'customer' } };
    const res = createMockRes();
    await ticketController.getTicket(req, res, (e) => { throw e; });

    assert.deepEqual(capturedFilter, { ticketId: 'TKT-20261129-9999', userId: 'customer-1' });
    assert.equal(res.statusCode, 404);
  });

  it('rejects invalid ticket status transitions with 400', async () => {
    SupportTicket.findOne = async () => ({
      _id: 't1',
      ticketId: 'TKT-20261129-0001',
      status: 'closed',
      conversationId: 'conv-1',
    });

    let caught = null;
    await adminController.updateTicket(
      { params: { id: 'TKT-20261129-0001' }, body: { status: 'resolved' }, user: { _id: 'agent-1', role: 'support' } },
      createMockRes(),
      (err) => { caught = err; }
    );

    assert.equal(caught.statusCode, 400);
    assert.match(caught.message, /Invalid status transition/i);
  });

  it('allows support agent to resolve a ticket and unlocks conversation status', async () => {
    let saved = false;
    let convUpdate = null;

    SupportTicket.findOne = async () => ({
      _id: 't1',
      ticketId: 'TKT-20261129-0001',
      status: 'in_progress',
      priority: 'high',
      conversationId: 'conv-1',
      save: async () => { saved = true; },
      toObject() {
        return {
          _id: this._id,
          ticketId: this.ticketId,
          status: this.status,
          priority: this.priority,
          conversationId: this.conversationId,
          resolvedAt: this.resolvedAt,
        };
      },
    });
    Conversation.findByIdAndUpdate = async (id, update) => {
      convUpdate = { id, update };
      return {};
    };

    const req = {
      params: { id: 'TKT-20261129-0001' },
      body: { status: 'resolved', resolution: 'Replacement dispatched' },
      user: { _id: 'agent-1', role: 'support' },
      app: { get: () => null },
    };
    const res = createMockRes();
    await adminController.updateTicket(req, res, (e) => { throw e; });

    assert.equal(saved, true);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ticket.status, 'resolved');
    assert.equal(convUpdate.id, 'conv-1');
    assert.equal(convUpdate.update.$set.status, 'resolved');
  });

  it('enforces admin-only RBAC for admin endpoints (403 for support/customer)', () => {
    const adminOnly = requireRole('admin');

    let res = createMockRes();
    let nextCalled = false;
    adminOnly({ user: { role: 'support' } }, res, () => { nextCalled = true; });
    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);

    res = createMockRes();
    adminOnly({ user: { role: 'admin' } }, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
  });
});
