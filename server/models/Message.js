/**
 * models/Message.js — Message Mongoose Schema
 *
 * Represents a single message within a conversation.
 * Roles: user (customer), assistant (AI), system, human_agent (support staff)
 *
 * When escalationTriggered is true, this message was the one that caused
 * the conversation to escalate to human support.
 */

'use strict';

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Message must belong to a conversation'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for system messages
    },
    role: {
      type: String,
      enum: {
        values: ['user', 'assistant', 'system', 'human_agent'],
        message: 'Invalid message role',
      },
      required: [true, 'Message role is required'],
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      maxlength: [10000, 'Message content too long'],
    },
    // Which AI tools were used to generate this response
    toolsUsed: {
      type: [String],
      default: [],
    },
    // Source documents used for grounding (RAG citations)
    sources: [
      {
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'KnowledgeDocument' },
        chunkId: { type: String },
        score: { type: Number },
        title: { type: String },
        _id: false,
      },
    ],
    // Whether this message triggered escalation
    escalationTriggered: {
      type: Boolean,
      default: false,
    },
    escalationReason: {
      type: String,
      default: null,
    },
    // Track detected intent for analytics
    detectedIntent: {
      type: String,
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false, // Using custom timestamp field
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
messageSchema.index({ conversationId: 1, timestamp: 1 }); // Load conversation history

const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
