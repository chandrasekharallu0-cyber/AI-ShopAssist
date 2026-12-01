/**
 * services/escalationEngine.js — Deterministic Server-Side Escalation Engine
 *
 * "A support agent that knows when to stop."
 *
 * Evaluates incoming messages and conversation state BEFORE Gemini is called
 * for high-risk scenarios, plus post-tool checks. The AI model can never
 * override these rules.
 */

'use strict';

const ESCALATION_RULES = [
  {
    category: 'user_requested',
    patterns: [
      /\b(human|real person|live agent|support agent|representative|manager|supervisor)\b/i,
      /\b(talk to|speak to|connect me|transfer me).*(human|agent|person|support)\b/i,
    ],
    reason: 'Customer explicitly requested to speak with a human support agent.',
  },
  {
    category: 'payment_failure',
    patterns: [
      /\b(payment failed|transaction failed|charged twice|double charge|duplicate payment|debited twice|upi failed|money deducted)\b/i,
    ],
    reason: 'Customer reported a payment failure or duplicate charge.',
  },
  {
    category: 'damaged_product',
    patterns: [
      /\b(damaged|broken|cracked|defective|not working on arrival|dead on arrival|missing item|wrong item|missing product)\b/i,
    ],
    reason: 'Customer reported a damaged, defective, or missing product.',
  },
  {
    category: 'refund_dispute',
    patterns: [
      /\b(refund|money back|chargeback|dispute)\b/i,
    ],
    reason: 'Customer requested a refund or raised a refund dispute.',
  },
  {
    category: 'missing_order',
    patterns: [
      /\b(never arrived|never received|not received|package.*lost|lost in transit|marked delivered.*(not|never)|stolen package|missing order)\b/i,
    ],
    reason: 'Customer reported a missing or lost order.',
  },
  {
    category: 'sensitive_complaint',
    patterns: [
      /\b(legal action|consumer court|lawsuit|fraud|scam|police complaint|harassment)\b/i,
    ],
    reason: 'Customer raised a sensitive or legal complaint requiring human review.',
  },
];

/**
 * Deterministically evaluates whether a customer message must escalate immediately.
 *
 * @param {string} message
 * @param {object} [conversation]
 * @returns {{ escalate: boolean, category?: string, reason?: string }}
 */
function evaluateEscalation(message, conversation = {}) {
  if (conversation?.status === 'escalated') {
    return {
      escalate: true,
      category: 'already_escalated',
      reason: 'Conversation is already escalated to human support.',
    };
  }

  if ((conversation?.metadata?.failedAttempts || 0) >= 3) {
    return {
      escalate: true,
      category: 'repeated_failure',
      reason: 'Conversation reached maximum unsuccessful AI resolution attempts (3+).',
    };
  }

  if (!message || typeof message !== 'string') {
    return { escalate: false };
  }

  for (const rule of ESCALATION_RULES) {
    if (rule.patterns.some((re) => re.test(message))) {
      return {
        escalate: true,
        category: rule.category,
        reason: rule.reason,
      };
    }
  }

  return { escalate: false };
}

/**
 * Evaluates tool output for deterministic post-tool escalation triggers.
 *
 * @param {string} toolName
 * @param {object} toolOutput
 * @returns {{ escalate: boolean, category?: string, reason?: string }}
 */
function evaluatePostToolEscalation(toolName, toolOutput) {
  if (!toolOutput || typeof toolOutput !== 'object') {
    return { escalate: false };
  }

  if (toolName === 'getOrderStatus' && toolOutput.requiresEscalation) {
    return {
      escalate: true,
      category: toolOutput.authorized === false ? 'unauthorized_order' : 'missing_order',
      reason: toolOutput.message || 'Order lookup could not be verified on this account.',
    };
  }

  return { escalate: false };
}

module.exports = {
  ESCALATION_RULES,
  evaluateEscalation,
  evaluatePostToolEscalation,
};
