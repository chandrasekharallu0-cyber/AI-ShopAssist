/**
 * tools/toolDefinitions.js — Gemini Function Calling Declarations
 *
 * Defines the 4 controlled backend tools exposed to Gemini:
 * 1. searchProducts
 * 2. searchStoreKnowledge
 * 3. getOrderStatus
 * 4. createSupportTicket
 *
 * Note: userId and conversationId are NEVER model parameters — they are
 * injected server-side by toolExecutor from the authenticated request.
 */

'use strict';

const { SchemaType } = require('@google/generative-ai');

const toolDefinitions = [
  {
    functionDeclarations: [
      {
        name: 'searchProducts',
        description:
          'Search the ShopAssist product catalog for product details, prices, availability, and specifications.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: {
              type: SchemaType.STRING,
              description: 'Natural language product search query, e.g. "blue wireless headphones" or "laptop stand"',
            },
            category: {
              type: SchemaType.STRING,
              description: 'Optional category filter: Audio, Wearables, Accessories, Home & Office, Smart Home',
            },
            inStockOnly: {
              type: SchemaType.BOOLEAN,
              description: 'If true, only return products currently in stock',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'searchStoreKnowledge',
        description:
          'Search official ShopAssist store policies and FAQs (return policy, refund policy, shipping policy, warranty, general FAQ).',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: {
              type: SchemaType.STRING,
              description: 'Policy or store question to search for',
            },
            category: {
              type: SchemaType.STRING,
              description: 'Optional policy category: return_policy, refund_policy, shipping_policy, warranty, faq, general',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'getOrderStatus',
        description:
          'Look up the authenticated customer\'s order status, tracking number, courier, and estimated delivery by Order ID.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            orderId: {
              type: SchemaType.STRING,
              description: 'The order ID provided by the customer, e.g. "ORD-2024-001"',
            },
          },
          required: ['orderId'],
        },
      },
      {
        name: 'createSupportTicket',
        description:
          'Escalate the conversation to a human support agent and create a support ticket. Use whenever the issue involves refunds, damaged items, payment failures, missing orders, explicit human requests, or missing information.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            escalationReason: {
              type: SchemaType.STRING,
              description: 'Clear summary of why human support is needed',
            },
            escalationCategory: {
              type: SchemaType.STRING,
              description:
                'One of: missing_knowledge, refund_dispute, payment_failure, damaged_product, missing_order, user_requested, repeated_failure, sensitive_complaint, unauthorized_order',
            },
          },
          required: ['escalationReason', 'escalationCategory'],
        },
      },
    ],
  },
];

module.exports = toolDefinitions;
