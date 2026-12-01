/**
 * services/agentOrchestrator.js — Controlled Single-Agent Orchestrator
 *
 * Workflow:
 * 1. Refuse autonomous AI responses if conversation is already escalated.
 * 2. Run deterministic pre-checks for high-risk escalation triggers
 *    (explicit human request, refund, payment failure, damaged/missing item,
 *     or >= 3 repeated failures).
 * 3. Run Gemini chat with controlled function calling (up to 5 tool rounds).
 * 4. Execute tools strictly server-side with authenticated { userId, conversationId }.
 * 5. Never claim a ticket was created unless the backend confirms creation.
 */

'use strict';

const { getChatModel } = require('../config/gemini');
const toolDefinitions = require('../tools/toolDefinitions');
const { executeTool } = require('../tools/toolExecutor');
const { evaluateEscalation } = require('./escalationEngine');

const MAX_TOOL_TURNS = 5;

/**
 * Backward-compatible wrapper delegating to escalationEngine.evaluateEscalation.
 */
function checkDeterministicEscalation(message, conversation) {
  return evaluateEscalation(message, conversation);
}

/**
 * Formats stored DB messages into Gemini chat history format.
 * Only includes user/assistant turns, ending cleanly before the new user message.
 * @param {Array<object>} messages
 * @returns {Array<object>}
 */
function formatHistoryForGemini(messages = []) {
  const formatted = [];
  for (const msg of messages.slice(-16)) {
    if (msg.role === 'user') {
      formatted.push({ role: 'user', parts: [{ text: String(msg.content) }] });
    } else if (msg.role === 'assistant') {
      formatted.push({ role: 'model', parts: [{ text: String(msg.content) }] });
    }
  }
  // Gemini requires history to start with a 'user' turn
  while (formatted.length > 0 && formatted[0].role !== 'user') {
    formatted.shift();
  }
  return formatted;
}

/**
 * Runs the controlled AI agent turn for a customer message.
 *
 * @param {object} params
 * @param {string} params.message
 * @param {object} params.conversation - Mongoose Conversation doc or plain object
 * @param {Array<object>} [params.history=[]] - Prior messages in this conversation
 * @param {string|object} params.userId - Authenticated user ID
 * @param {object} [params.modelOverride] - Optional mock model for unit testing
 * @returns {Promise<object>}
 */
async function runAgentTurn({ message, conversation, history = [], userId, modelOverride = null }) {
  const conversationId = conversation._id;

  // 1. Refuse AI autonomous answers if conversation is already escalated
  if (conversation.status === 'escalated') {
    return {
      content:
        'This conversation has already been escalated to our human support team. A support agent will assist you shortly.',
      toolsUsed: [],
      sources: [],
      escalated: true,
      ticket: null,
      detectedIntent: 'already_escalated',
    };
  }

  // 2. Deterministic pre-Gemini escalation check
  const preCheck = checkDeterministicEscalation(message, conversation);
  if (preCheck.escalate) {
    const ticketResult = await executeTool(
      'createSupportTicket',
      {
        escalationReason: preCheck.reason,
        escalationCategory: preCheck.category,
      },
      { userId, conversationId }
    );

    if (ticketResult && ticketResult.created) {
      return {
        content: `I'm connecting you with a human support specialist so this is handled safely. Support ticket **${ticketResult.ticketId}** (priority: ${ticketResult.priority}) has been created for you.`,
        toolsUsed: ['createSupportTicket'],
        sources: [],
        escalated: true,
        ticket: ticketResult,
        detectedIntent: preCheck.category,
      };
    }

    return {
      content:
        'This issue requires a human support specialist, but I could not confirm ticket creation right now. Please try again or contact support@shopassist.demo.',
      toolsUsed: ['createSupportTicket'],
      sources: [],
      escalated: false,
      ticket: null,
      detectedIntent: preCheck.category,
    };
  }

  // 3. Run Gemini with controlled tool calling
  const toolsUsed = [];
  const sources = [];
  let createdTicket = null;
  let hadEmptyToolResult = false;

  try {
    const model = modelOverride || getChatModel(toolDefinitions);
    const chat = model.startChat({
      history: formatHistoryForGemini(history),
    });

    let result = await chat.sendMessage(message);
    let response = result.response;

    for (let turn = 0; turn < MAX_TOOL_TURNS; turn += 1) {
      const calls = typeof response.functionCalls === 'function' ? response.functionCalls() : null;
      if (!calls || calls.length === 0) {
        break;
      }

      const functionResponses = [];
      for (const call of calls) {
        toolsUsed.push(call.name);
        const toolOutput = await executeTool(call.name, call.args || {}, {
          userId,
          conversationId,
        });

        if (call.name === 'searchStoreKnowledge' && Array.isArray(toolOutput.sources)) {
          sources.push(...toolOutput.sources);
        }
        if (call.name === 'createSupportTicket' && toolOutput.created) {
          createdTicket = toolOutput;
        }
        if (toolOutput.found === false) {
          hadEmptyToolResult = true;
        }

        functionResponses.push({
          functionResponse: {
            name: call.name,
            response: { result: toolOutput },
          },
        });
      }

      result = await chat.sendMessage(functionResponses);
      response = result.response;
    }

    const text = (typeof response.text === 'function' ? response.text() : '')?.trim();

    return {
      content:
        text ||
        'I could not find enough verified store information to answer that safely. Would you like me to connect you with a human support agent?',
      toolsUsed: [...new Set(toolsUsed)],
      sources,
      escalated: Boolean(createdTicket),
      ticket: createdTicket,
      hadEmptyToolResult,
      detectedIntent: toolsUsed[0] || 'general',
    };
  } catch (error) {
    console.error('[AgentOrchestrator] Gemini error:', error.message);
    return {
      content:
        'I am temporarily unable to reach our AI assistant. Please try again in a moment, or ask to speak with a human agent.',
      toolsUsed,
      sources,
      escalated: false,
      ticket: null,
      hadEmptyToolResult: true,
      detectedIntent: 'ai_error',
    };
  }
}

module.exports = {
  runAgentTurn,
  checkDeterministicEscalation,
  formatHistoryForGemini,
};
