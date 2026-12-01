/**
 * models/Conversation.js — Conversation Mongoose Schema
 *
 * Represents a single customer support session.
 * Status flow: active → escalated → resolved/closed
 * Once escalated, the AI must not answer further.
 */

'use strict';

const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Conversation must belong to a user'],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'escalated', 'resolved', 'closed'],
        message: 'Invalid conversation status',
      },
      default: 'active',
      index: true,
    },
    escalatedAt: {
      type: Date,
      default: null,
    },
    supportTicketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupportTicket',
      default: null,
    },
    metadata: {
      totalMessages: { type: Number, default: 0 },
      failedAttempts: { type: Number, default: 0 }, // Times AI couldn't answer
      lastTopics: { type: [String], default: [] },   // Last 3 detected intents
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
conversationSchema.index({ userId: 1, createdAt: -1 }); // List user conversations
conversationSchema.index({ status: 1, createdAt: -1 }); // Dashboard queries

// ─── Instance Methods ─────────────────────────────────────────────────────────

/**
 * Returns true if this conversation has been escalated.
 * The AI must not answer questions in an escalated conversation.
 */
conversationSchema.methods.isEscalated = function () {
  return this.status === 'escalated';
};

/**
 * Marks the conversation as escalated and records the escalation time.
 * @param {mongoose.Types.ObjectId} ticketId
 */
conversationSchema.methods.escalate = async function (ticketId) {
  this.status = 'escalated';
  this.escalatedAt = new Date();
  this.supportTicketId = ticketId;
  return this.save();
};

const Conversation = mongoose.model('Conversation', conversationSchema);
module.exports = Conversation;
