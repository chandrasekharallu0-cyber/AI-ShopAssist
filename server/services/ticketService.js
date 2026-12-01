/**
 * services/ticketService.js — Support Ticket Lifecycle & Dashboard Service
 *
 * Responsibilities:
 * - Backend-confirmed ticket creation with duplicate prevention
 * - Conversation summary generation (deterministic fallback; safe on AI failure)
 * - Strict customer isolation (`userId` scoped)
 * - Validated ticket status transitions
 * - Support dashboard queries and stats
 */

'use strict';

const crypto = require('crypto');
const mongoose = require('mongoose');
const SupportTicket = require('../models/SupportTicket');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

const VALID_CATEGORIES = new Set([
  'missing_knowledge',
  'refund_dispute',
  'payment_failure',
  'damaged_product',
  'missing_order',
  'user_requested',
  'repeated_failure',
  'sensitive_complaint',
  'unauthorized_order',
]);

const VALID_STATUS_TRANSITIONS = {
  open: ['in_progress', 'waiting_customer', 'resolved', 'closed'],
  in_progress: ['open', 'waiting_customer', 'resolved', 'closed'],
  waiting_customer: ['in_progress', 'resolved', 'closed'],
  resolved: ['closed', 'in_progress'],
  closed: ['open'],
};

/**
 * Checks whether a ticket status transition is permitted.
 * @param {string} currentStatus
 * @param {string} nextStatus
 * @returns {boolean}
 */
function isValidStatusTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowed = VALID_STATUS_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

/**
 * Generates a unique human-readable ticket ID: TKT-YYYYMMDD-XXXX
 * @returns {string}
 */
function generateTicketId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TKT-${datePart}-${randPart}`;
}

/**
 * Builds a concise conversation summary from recent messages.
 * @param {string|object} conversationId
 * @returns {Promise<string>}
 */
async function buildConversationSummary(conversationId) {
  const recent = await Message.find({ conversationId })
    .sort({ timestamp: -1 })
    .limit(6)
    .lean();

  if (!recent || recent.length === 0) {
    return 'Customer escalated at start of conversation.';
  }

  return recent
    .reverse()
    .map((m) => `${m.role}: ${String(m.content).slice(0, 160)}`)
    .join(' | ');
}

/**
 * Finds a ticket by MongoDB _id or human-readable ticketId (e.g. TKT-20261129-CA62).
 * Optionally scopes to userId for customer isolation.
 *
 * @param {string} idOrTicketId
 * @param {string|object} [userId]
 * @returns {Promise<object|null>}
 */
async function findTicketByIdentifier(idOrTicketId, userId = null) {
  if (!idOrTicketId || typeof idOrTicketId !== 'string') return null;

  const filter = {};
  if (mongoose.Types.ObjectId.isValid(idOrTicketId)) {
    filter._id = idOrTicketId;
  } else {
    filter.ticketId = idOrTicketId.trim().toUpperCase();
  }

  if (userId) {
    filter.userId = userId;
  }

  return SupportTicket.findOne(filter);
}

/**
 * Creates a confirmed support ticket with duplicate prevention and locks the conversation.
 * Never claims creation unless MongoDB write succeeds.
 */
async function createTicket({ userId, conversationId, escalationReason, escalationCategory }) {
  if (!userId || !conversationId) {
    return {
      created: false,
      message: 'Missing user or conversation context for ticket creation.',
    };
  }

  const category = VALID_CATEGORIES.has(escalationCategory)
    ? escalationCategory
    : 'missing_knowledge';

  const reason =
    typeof escalationReason === 'string' && escalationReason.trim().length >= 5
      ? escalationReason.trim().slice(0, 1000)
      : 'Escalated to human support agent.';

  try {
    // 1. Duplicate prevention: check conversation link OR active open ticket for this conversation
    const existingConv = await Conversation.findOne({ _id: conversationId, userId });
    if (!existingConv) {
      return {
        created: false,
        message: 'Conversation not found for this user.',
      };
    }

    if (existingConv.supportTicketId) {
      const existingByLink = await SupportTicket.findOne({
        _id: existingConv.supportTicketId,
        userId,
      }).lean();
      if (existingByLink) {
        return {
          created: true,
          alreadyExisted: true,
          ticketId: existingByLink.ticketId,
          status: existingByLink.status,
          priority: existingByLink.priority,
          escalationCategory: existingByLink.escalationCategory,
        };
      }
    }

    const existingOpen = await SupportTicket.findOne({
      conversationId,
      userId,
      status: { $in: ['open', 'in_progress', 'waiting_customer'] },
    }).lean();

    if (existingOpen) {
      return {
        created: true,
        alreadyExisted: true,
        ticketId: existingOpen.ticketId,
        status: existingOpen.status,
        priority: existingOpen.priority,
        escalationCategory: existingOpen.escalationCategory,
      };
    }

    // 2. Create ticket in MongoDB
    const ticketId = generateTicketId();
    const priority = SupportTicket.getPriorityForCategory(category);
    const conversationSummary = await buildConversationSummary(conversationId);

    const ticket = await SupportTicket.create({
      ticketId,
      conversationId,
      userId,
      status: 'open',
      priority,
      escalationReason: reason,
      escalationCategory: category,
      conversationSummary,
    });

    // 3. Lock conversation against autonomous AI replies
    await Conversation.findOneAndUpdate(
      { _id: conversationId, userId },
      {
        $set: {
          status: 'escalated',
          escalatedAt: new Date(),
          supportTicketId: ticket._id,
        },
      }
    );

    return {
      created: true,
      alreadyExisted: false,
      ticketId: ticket.ticketId,
      status: ticket.status,
      priority: ticket.priority,
      escalationCategory: ticket.escalationCategory,
    };
  } catch (error) {
    console.error('[TicketService] Failed to create support ticket:', error.message);
    return {
      created: false,
      message: 'Could not confirm support ticket creation due to a server error.',
    };
  }
}

/**
 * Lists tickets belonging strictly to the authenticated customer.
 */
async function listCustomerTickets(userId) {
  return SupportTicket.find({ userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
}

/**
 * Lists all tickets for support/admin dashboard with optional filters.
 */
async function listAllTickets({ status, priority, page = 1, limit = 25 } = {}) {
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

  const allowedStatuses = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'];
  const allowedPriorities = ['low', 'medium', 'high', 'urgent'];

  const query = {};
  if (status) {
    const normStatus = String(status).trim().toLowerCase();
    if (!allowedStatuses.includes(normStatus)) {
      throw Object.assign(new Error('Invalid ticket status filter.'), { statusCode: 400 });
    }
    query.status = normStatus;
  }
  if (priority) {
    const normPriority = String(priority).trim().toLowerCase();
    if (!allowedPriorities.includes(normPriority)) {
      throw Object.assign(new Error('Invalid ticket priority filter.'), { statusCode: 400 });
    }
    query.priority = normPriority;
  }

  const [tickets, total] = await Promise.all([
    SupportTicket.find(query)
      .populate('userId', 'name email')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    SupportTicket.countDocuments(query),
  ]);

  return {
    tickets,
    total,
    page: safePage,
    pages: Math.ceil(total / safeLimit),
  };
}

/**
 * Updates ticket status, assignment, priority, or resolution with transition validation.
 */
async function updateTicket(idOrTicketId, updates, actorUser) {
  const ticket = await findTicketByIdentifier(idOrTicketId);
  if (!ticket) {
    throw Object.assign(new Error('Support ticket not found.'), { statusCode: 404 });
  }

  if (updates.status && !isValidStatusTransition(ticket.status, updates.status)) {
    throw Object.assign(
      new Error(`Invalid status transition from "${ticket.status}" to "${updates.status}".`),
      { statusCode: 400 }
    );
  }

  if (updates.assignedTo) {
    if (!mongoose.Types.ObjectId.isValid(updates.assignedTo)) {
      throw Object.assign(new Error('Invalid assignedTo user ID.'), { statusCode: 400 });
    }
    const assignee = await User.findById(updates.assignedTo).select('role').lean();
    if (!assignee || !['support', 'admin'].includes(assignee.role)) {
      throw Object.assign(
        new Error('Tickets can only be assigned to support or admin users.'),
        { statusCode: 400 }
      );
    }
    ticket.assignedTo = updates.assignedTo;
  } else if (updates.status === 'in_progress' && !ticket.assignedTo && actorUser?._id) {
    ticket.assignedTo = actorUser._id;
  }

  if (updates.priority) ticket.priority = updates.priority;
  if (updates.resolution !== undefined) ticket.resolution = updates.resolution;

  if (updates.status) {
    ticket.status = updates.status;
    if (updates.status === 'resolved' || updates.status === 'closed') {
      ticket.resolvedAt = new Date();
      await Conversation.findByIdAndUpdate(ticket.conversationId, {
        $set: { status: updates.status },
      });
    } else if (updates.status === 'open' || updates.status === 'in_progress') {
      await Conversation.findByIdAndUpdate(ticket.conversationId, {
        $set: { status: 'escalated' },
      });
    }
  }

  await ticket.save();
  return ticket.toObject();
}

/**
 * Returns dashboard statistics for support/admin.
 */
async function getDashboardStats() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [openTickets, inProgressTickets, resolvedToday, urgentTickets, totalTickets] =
    await Promise.all([
      SupportTicket.countDocuments({ status: 'open' }),
      SupportTicket.countDocuments({ status: 'in_progress' }),
      SupportTicket.countDocuments({
        status: { $in: ['resolved', 'closed'] },
        resolvedAt: { $gte: startOfDay },
      }),
      SupportTicket.countDocuments({
        priority: 'urgent',
        status: { $in: ['open', 'in_progress', 'waiting_customer'] },
      }),
      SupportTicket.countDocuments({}),
    ]);

  return {
    openTickets,
    inProgressTickets,
    resolvedToday,
    urgentTickets,
    totalTickets,
  };
}

module.exports = {
  VALID_STATUS_TRANSITIONS,
  isValidStatusTransition,
  generateTicketId,
  buildConversationSummary,
  findTicketByIdentifier,
  createTicket,
  listCustomerTickets,
  listAllTickets,
  updateTicket,
  getDashboardStats,
};
