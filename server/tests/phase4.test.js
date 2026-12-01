/**
 * tests/phase4.test.js — Phase 4 Gemini AI Agent & Controlled Tools Tests
 *
 * Uses Node.js built-in test runner (`node --test tests`)
 */

'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const toolDefinitions = require('../tools/toolDefinitions');
const { executeTool } = require('../tools/toolExecutor');
const getOrderStatus = require('../tools/getOrderStatus');
const createSupportTicket = require('../tools/createSupportTicket');
const {
  runAgentTurn,
  checkDeterministicEscalation,
  formatHistoryForGemini,
} = require('../services/agentOrchestrator');
const Order = require('../models/Order');
const SupportTicket = require('../models/SupportTicket');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Product = require('../models/Product');

describe('Phase 4: Tool Definitions & Executor', () => {
  it('exposes the 4 controlled backend tools without userId/conversationId parameters', () => {
    const declarations = toolDefinitions[0].functionDeclarations;
    const names = declarations.map((d) => d.name);
    assert.deepEqual(names, [
      'searchProducts',
      'searchStoreKnowledge',
      'getOrderStatus',
      'createSupportTicket',
    ]);

    for (const decl of declarations) {
      const props = decl.parameters?.properties || {};
      assert.equal(props.userId, undefined);
      assert.equal(props.conversationId, undefined);
    }
  });

  it('rejects unknown or unauthorized tool names safely', async () => {
    const result = await executeTool('dropDatabase', {}, { userId: 'u1', conversationId: 'c1' });
    assert.equal(result.error, true);
    assert.match(result.message, /Unknown or unauthorized tool/i);
  });
});

describe('Phase 4: Secure Order Lookup Tool', () => {
  const originalFindOne = Order.findOne;

  afterEach(() => {
    Order.findOne = originalFindOne;
  });

  it('rejects unauthenticated order lookup', async () => {
    const res = await getOrderStatus({ orderId: 'ORD-2024-001' }, {});
    assert.equal(res.found, false);
    assert.equal(res.authorized, false);
    assert.equal(res.requiresEscalation, true);
  });

  it('asks for clarification on invalid order ID format without querying DB', async () => {
    let dbCalled = false;
    Order.findOne = () => {
      dbCalled = true;
      return { lean: async () => null };
    };

    const res = await getOrderStatus({ orderId: 'bad order!!' }, { userId: 'user-1' });
    assert.equal(dbCalled, false);
    assert.equal(res.needsClarification, true);
  });

  it('always scopes Order.findOne by userId and escalates when not found', async () => {
    let capturedQuery = null;
    Order.findOne = (q) => {
      capturedQuery = q;
      return { lean: async () => null };
    };

    const res = await getOrderStatus({ orderId: 'ord-2024-999' }, { userId: 'user-1' });
    assert.deepEqual(capturedQuery, { orderId: 'ORD-2024-999', userId: 'user-1' });
    assert.equal(res.found, false);
    assert.equal(res.requiresEscalation, true);
  });

  it('returns order details when order belongs to authenticated user', async () => {
    Order.findOne = () => ({
      lean: async () => ({
        orderId: 'ORD-2024-001',
        status: 'shipped',
        paymentStatus: 'paid',
        trackingNumber: 'TRK123',
        courier: 'Delhivery',
        total: 3999,
        items: [{ name: 'Headphones', sku: 'AUD-WLH-001', quantity: 1, price: 3999 }],
      }),
    });

    const res = await getOrderStatus({ orderId: 'ORD-2024-001' }, { userId: 'user-1' });
    assert.equal(res.found, true);
    assert.equal(res.order.orderId, 'ORD-2024-001');
    assert.equal(res.order.status, 'shipped');
  });
});

describe('Phase 4: Support Ticket Creation Tool', () => {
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

  it('creates a confirmed ticket and locks the conversation', async () => {
    Conversation.findOne = async () => ({ _id: 'conv-1', userId: 'user-1', supportTicketId: null });
    SupportTicket.findOne = () => ({ lean: async () => null });
    Message.find = () => ({
      sort: () => ({
        limit: () => ({
          lean: async () => [{ role: 'user', content: 'My item arrived broken' }],
        }),
      }),
    });

    let lockedUpdate = null;
    Conversation.findOneAndUpdate = async (filter, update) => {
      lockedUpdate = { filter, update };
      return {};
    };

    SupportTicket.create = async (doc) => ({
      _id: 'tkt-obj-1',
      ...doc,
    });

    const res = await createSupportTicket(
      { escalationReason: 'Damaged headphones on delivery', escalationCategory: 'damaged_product' },
      { userId: 'user-1', conversationId: 'conv-1' }
    );

    assert.equal(res.created, true);
    assert.match(res.ticketId, /^TKT-\d{8}-[A-F0-9]{4}$/);
    assert.equal(res.priority, 'high');
    assert.equal(lockedUpdate.update.$set.status, 'escalated');
  });
});

describe('Phase 4: Agent Orchestrator & Deterministic Escalation', () => {
  const originals = {};

  beforeEach(() => {
    originals.convFindOne = Conversation.findOne;
    originals.convUpdate = Conversation.findOneAndUpdate;
    originals.ticketCreate = SupportTicket.create;
    originals.msgFind = Message.find;
    originals.prodFind = Product.find;
  });

  afterEach(() => {
    Conversation.findOne = originals.convFindOne;
    Conversation.findOneAndUpdate = originals.convUpdate;
    SupportTicket.create = originals.ticketCreate;
    Message.find = originals.msgFind;
    Product.find = originals.prodFind;
  });

  it('detects deterministic escalation triggers before calling Gemini', () => {
    assert.equal(checkDeterministicEscalation('I want a refund', {}).escalate, true);
    assert.equal(checkDeterministicEscalation('My product arrived damaged', {}).escalate, true);
    assert.equal(checkDeterministicEscalation('I was charged twice', {}).escalate, true);
    assert.equal(checkDeterministicEscalation('Let me talk to a human agent', {}).escalate, true);
    assert.equal(
      checkDeterministicEscalation('hello', { metadata: { failedAttempts: 3 } }).category,
      'repeated_failure'
    );
    assert.equal(checkDeterministicEscalation('What is your return policy?', {}).escalate, false);
  });

  it('refuses autonomous AI replies when conversation is already escalated', async () => {
    const res = await runAgentTurn({
      message: 'Are headphones in stock?',
      conversation: { _id: 'conv-1', status: 'escalated' },
      userId: 'user-1',
    });

    assert.equal(res.escalated, true);
    assert.equal(res.detectedIntent, 'already_escalated');
    assert.equal(res.toolsUsed.length, 0);
  });

  it('executes Gemini function-calling loop and returns grounded answer', async () => {
    Product.find = () => ({
      select: () => ({
        lean: async () => [
          {
            _id: 'p1',
            sku: 'AUD-WLH-001',
            name: 'SoundCore Pulse Wireless Headphones',
            description: 'Midnight Blue wireless headphones',
            category: 'Audio',
            price: 3999,
            currency: 'INR',
            stock: 42,
            inStock: true,
            tags: ['wireless', 'headphones', 'blue'],
            embedding: [],
          },
        ],
      }),
    });

    let step = 0;
    const mockModel = {
      startChat: () => ({
        sendMessage: async () => {
          step += 1;
          if (step === 1) {
            return {
              response: {
                functionCalls: () => [
                  { name: 'searchProducts', args: { query: 'wireless headphones' } },
                ],
                text: () => '',
              },
            };
          }
          return {
            response: {
              functionCalls: () => [],
              text: () => 'The SoundCore Pulse Wireless Headphones are INR 3999 and currently in stock.',
            },
          };
        },
      }),
    };

    const res = await runAgentTurn({
      message: 'Do you have wireless headphones?',
      conversation: { _id: 'conv-1', status: 'active', metadata: { failedAttempts: 0 } },
      history: [],
      userId: 'user-1',
      modelOverride: mockModel,
    });

    assert.deepEqual(res.toolsUsed, ['searchProducts']);
    assert.equal(res.escalated, false);
    assert.match(res.content, /3999/);
  });

  it('handles Gemini API errors gracefully without crashing', async () => {
    const failingModel = {
      startChat: () => ({
        sendMessage: async () => {
          throw new Error('503 Service Unavailable');
        },
      }),
    };

    const res = await runAgentTurn({
      message: 'What headphones do you sell?',
      conversation: { _id: 'conv-1', status: 'active', metadata: { failedAttempts: 0 } },
      userId: 'user-1',
      modelOverride: failingModel,
    });

    assert.equal(res.detectedIntent, 'ai_error');
    assert.match(res.content, /temporarily unable/i);
  });

  it('formatHistoryForGemini strips leading assistant turns', () => {
    const formatted = formatHistoryForGemini([
      { role: 'assistant', content: 'Welcome!' },
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello!' },
    ]);
    assert.equal(formatted.length, 2);
    assert.equal(formatted[0].role, 'user');
  });
});
