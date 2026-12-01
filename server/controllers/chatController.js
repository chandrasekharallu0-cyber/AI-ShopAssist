/**
 * controllers/chatController.js — Chat & Conversation Persistence Controller
 *
 * Implements:
 * - sendMessage: creates/loads conversation, saves user message, runs agentOrchestrator,
 *   saves assistant response, updates conversation metadata.
 * - getConversations: lists authenticated user's conversations.
 * - getConversation: returns single user-owned conversation + messages + ticket.
 * - closeConversation: closes a user-owned conversation.
 */

'use strict';

const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const SupportTicket = require('../models/SupportTicket');
const { runAgentTurn } = require('../services/agentOrchestrator');

/**
 * POST /api/chat
 */
async function sendMessage(req, res, next) {
  try {
    const userId = req.user._id;
    const { message, conversationId } = req.body;

    let conversation = null;
    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid conversation ID format.',
        });
      }

      // Strictly scope to authenticated user
      conversation = await Conversation.findOne({ _id: conversationId, userId });
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found.',
        });
      }
    } else {
      conversation = await Conversation.create({ userId });
    }

    // Load prior messages before saving the new one
    const history = await Message.find({ conversationId: conversation._id })
      .sort({ timestamp: 1 })
      .lean();

    // Save customer message
    const userMessage = await Message.create({
      conversationId: conversation._id,
      userId,
      role: 'user',
      content: message,
      timestamp: new Date(),
    });

    // Run controlled AI agent turn
    const agentResult = await runAgentTurn({
      message,
      conversation,
      history,
      userId,
    });

    // Save assistant message
    const assistantMessage = await Message.create({
      conversationId: conversation._id,
      userId: null,
      role: 'assistant',
      content: agentResult.content,
      toolsUsed: agentResult.toolsUsed,
      sources: agentResult.sources,
      escalationTriggered: agentResult.escalated,
      escalationReason: agentResult.ticket?.escalationCategory || null,
      detectedIntent: agentResult.detectedIntent,
      timestamp: new Date(),
    });

    // Update conversation metadata
    const failedAttempts = agentResult.escalated
      ? conversation.metadata?.failedAttempts || 0
      : agentResult.hadEmptyToolResult
      ? (conversation.metadata?.failedAttempts || 0) + 1
      : 0;

    await Conversation.findByIdAndUpdate(conversation._id, {
      $inc: { 'metadata.totalMessages': 2 },
      $set: { 'metadata.failedAttempts': failedAttempts },
    });

    return res.status(200).json({
      success: true,
      conversationId: conversation._id,
      userMessageId: userMessage._id,
      message: assistantMessage,
      escalated: agentResult.escalated,
      ticket: agentResult.ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/chat/conversations
 */
async function getConversations(req, res, next) {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/chat/conversations/:id
 */
async function getConversation(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.',
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    }).lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const [messages, ticket] = await Promise.all([
      Message.find({ conversationId: conversation._id }).sort({ timestamp: 1 }).lean(),
      conversation.supportTicketId
        ? SupportTicket.findOne({ _id: conversation.supportTicketId, userId: req.user._id }).lean()
        : null,
    ]);

    return res.status(200).json({
      success: true,
      conversation,
      messages,
      ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/conversations/:id/close
 */
async function closeConversation(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.',
      });
    }

    const conversation = await Conversation.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { $set: { status: 'closed' } },
      { new: true }
    ).lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  sendMessage,
  getConversations,
  getConversation,
  closeConversation,
};
