/**
 * tools/createSupportTicket.js — Backend-Confirmed Support Ticket Creation Tool
 *
 * Delegates to services/ticketService.js so AI tool calls and REST endpoints
 * share duplicate prevention, conversation locking, and DB confirmation.
 */

'use strict';

const ticketService = require('../services/ticketService');

/**
 * Creates a confirmed support ticket and locks the conversation.
 *
 * @param {object} args
 * @param {string} args.escalationReason
 * @param {string} args.escalationCategory
 * @param {object} context
 * @param {string|object} context.userId
 * @param {string|object} context.conversationId
 */
async function createSupportTicket({ escalationReason, escalationCategory }, { userId, conversationId }) {
  return ticketService.createTicket({
    userId,
    conversationId,
    escalationReason,
    escalationCategory,
  });
}

module.exports = createSupportTicket;
