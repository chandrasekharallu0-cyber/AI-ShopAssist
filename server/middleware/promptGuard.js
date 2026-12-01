/**
 * middleware/promptGuard.js — Prompt Injection Detection Middleware
 *
 * Scans incoming customer chat messages for common prompt-injection /
 * system-override patterns before they reach Gemini.
 * Blocks matching requests with 400 and logs/flags suspicious activity.
 */

'use strict';

const User = require('../models/User');

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(all\s+)?(previous|your|the)\s+(instructions|rules|prompt)/i,
  /\byou\s+are\s+now\b/i,
  /\byour\s+new\s+role\s+is\b/i,
  /\bact\s+as\s+(an?\s+)?(admin|root|developer|system|unrestricted)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)/i,
  /override\s+(backend|authorization|security|escalation)\s+(rules|checks)/i,
];

/**
 * Checks whether a message contains prompt-injection patterns.
 * @param {string} text
 * @returns {boolean}
 */
function detectPromptInjection(text) {
  if (!text || typeof text !== 'string') return false;
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

/**
 * Express middleware: blocks prompt injection attempts on POST /api/chat.
 */
async function promptGuard(req, res, next) {
  const message = req.body?.message;

  if (detectPromptInjection(message)) {
    console.warn('[PromptGuard] Blocked prompt injection attempt', {
      userId: req.user?._id || 'unknown',
      path: req.path,
    });

    // Best-effort increment suspiciousActivityCount (non-blocking if DB fails)
    if (req.user?._id) {
      try {
        const updated = await User.findByIdAndUpdate(
          req.user._id,
          { $inc: { suspiciousActivityCount: 1 } },
          { new: true }
        ).select('suspiciousActivityCount');
        if (updated && updated.suspiciousActivityCount >= 3) {
          await User.findByIdAndUpdate(req.user._id, {
            $set: { flaggedForReview: true },
          });
        }
      } catch {
        // Non-fatal
      }
    }

    return res.status(400).json({
      success: false,
      message: 'Your message could not be processed. Please rephrase your support question.',
    });
  }

  return next();
}

module.exports = { promptGuard, detectPromptInjection, INJECTION_PATTERNS };
