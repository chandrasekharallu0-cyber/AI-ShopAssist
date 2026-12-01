/**
 * models/SupportTicket.js — Support Ticket Mongoose Schema
 *
 * Created when the escalation engine determines the AI cannot safely resolve an issue.
 * A ticket is ONLY confirmed to the customer AFTER successful database creation.
 * Never claim a ticket exists before the DB confirms it.
 *
 * Priority mapping from escalation categories:
 * - payment_failure, duplicate_charge → urgent
 * - damaged_product, missing_order, refund_dispute → high
 * - repeated_failure, unauthorized_order → medium
 * - user_requested, missing_knowledge → medium / low
 */

'use strict';

const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema(
  {
    // Human-readable ticket ID (e.g. "TKT-20241101-0042")
    ticketId: {
      type: String,
      required: [true, 'Ticket ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Ticket must be linked to a conversation'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Ticket must belong to a user'],
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'],
        message: 'Invalid ticket status',
      },
      default: 'open',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'urgent'],
        message: 'Invalid ticket priority',
      },
      default: 'medium',
      index: true,
    },
    escalationReason: {
      type: String,
      required: [true, 'Escalation reason is required'],
      maxlength: [1000, 'Escalation reason too long'],
    },
    escalationCategory: {
      type: String,
      enum: {
        values: [
          'missing_knowledge',
          'refund_dispute',
          'payment_failure',
          'damaged_product',
          'missing_order',
          'user_requested',
          'repeated_failure',
          'sensitive_complaint',
          'unauthorized_order',
        ],
        message: 'Invalid escalation category',
      },
      required: [true, 'Escalation category is required'],
    },
    // AI-generated summary of the conversation for the support agent
    conversationSummary: {
      type: String,
      default: null,
    },
    resolution: {
      type: String,
      default: null,
      maxlength: [2000, 'Resolution note too long'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
supportTicketSchema.index({ userId: 1, createdAt: -1 });
supportTicketSchema.index({ status: 1, priority: -1, createdAt: -1 }); // Dashboard queue
supportTicketSchema.index({ assignedTo: 1, status: 1 });

// ─── Static Method: Determine Priority from Category ─────────────────────────

supportTicketSchema.statics.getPriorityForCategory = function (category) {
  const priorityMap = {
    payment_failure: 'urgent',
    damaged_product: 'high',
    refund_dispute: 'high',
    missing_order: 'high',
    user_requested: 'medium',
    repeated_failure: 'medium',
    unauthorized_order: 'medium',
    sensitive_complaint: 'high',
    missing_knowledge: 'low',
  };
  return priorityMap[category] || 'medium';
};

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
module.exports = SupportTicket;
