/**
 * tools/toolExecutor.js — Controlled Server-Side Tool Executor
 *
 * Routes Gemini function calls to verified backend tool implementations.
 * Always injects server-side `{ userId, conversationId }` from the
 * authenticated request so the AI model can never spoof user identity.
 */

'use strict';

const searchProducts = require('./searchProducts');
const searchStoreKnowledge = require('./searchStoreKnowledge');
const getOrderStatus = require('./getOrderStatus');
const createSupportTicket = require('./createSupportTicket');

const TOOL_MAP = {
  searchProducts,
  searchStoreKnowledge,
  getOrderStatus,
  createSupportTicket,
};

/**
 * Executes a named tool with validated arguments and server-side auth context.
 *
 * @param {string} toolName
 * @param {object} args
 * @param {object} context - { userId, conversationId }
 * @returns {Promise<object>}
 */
async function executeTool(toolName, args = {}, context = {}) {
  const handler = TOOL_MAP[toolName];
  if (!handler) {
    return {
      error: true,
      message: `Unknown or unauthorized tool: ${toolName}`,
    };
  }

  const safeArgs = args && typeof args === 'object' ? args : {};

  try {
    return await handler(safeArgs, {
      userId: context.userId,
      conversationId: context.conversationId,
    });
  } catch (error) {
    console.error(`[ToolExecutor] Error in ${toolName}:`, error.message);
    return {
      error: true,
      message: `Tool ${toolName} failed safely. Escalate to human support if needed.`,
    };
  }
}

module.exports = { executeTool, TOOL_MAP };
