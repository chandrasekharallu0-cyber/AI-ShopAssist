/**
 * controllers/adminController.js — Support Dashboard & Admin Controller
 *
 * Role permissions:
 * - support, admin: view stats, list all tickets, update ticket status/assignment, view ticket conversation
 * - admin only: list all conversations across store, trigger order seeding
 */

'use strict';

const ticketService = require('../services/ticketService');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

/**
 * GET /api/admin/stats
 */
async function getStats(req, res, next) {
  try {
    const stats = await ticketService.getDashboardStats();
    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/tickets
 */
async function listAllTickets(req, res, next) {
  try {
    const { status, priority, page, limit } = req.query;
    const result = await ticketService.listAllTickets({
      status,
      priority,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      count: result.tickets.length,
      total: result.total,
      page: result.page,
      pages: result.pages,
      tickets: result.tickets,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/admin/tickets/:id
 */
async function updateTicket(req, res, next) {
  try {
    const ticket = await ticketService.updateTicket(req.params.id, req.body, req.user);

    // Emit Socket.IO update if io is attached
    const io = req.app?.get?.('io');
    if (io && ticket.conversationId) {
      io.to(`conversation:${ticket.conversationId}`).emit('ticket_updated', {
        ticketId: ticket.ticketId,
        status: ticket.status,
        priority: ticket.priority,
        resolvedAt: ticket.resolvedAt,
      });
    }

    return res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/tickets/:id/conversation
 */
async function getTicketConversation(req, res, next) {
  try {
    const ticket = await ticketService.findTicketByIdentifier(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found.',
      });
    }

    const [conversation, messages] = await Promise.all([
      Conversation.findById(ticket.conversationId).populate('userId', 'name email').lean(),
      Message.find({ conversationId: ticket.conversationId }).sort({ timestamp: 1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      ticket: ticket.toObject ? ticket.toObject() : ticket,
      conversation,
      messages,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/conversations
 * Admin-only audit view of all conversations.
 */
async function listAllConversations(req, res, next) {
  try {
    const allowedStatuses = ['active', 'escalated', 'resolved', 'closed'];
    const query = {};
    if (req.query.status) {
      const normalized = String(req.query.status).trim().toLowerCase();
      if (!allowedStatuses.includes(normalized)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Must be one of: ${allowedStatuses.join(', ')}`,
        });
      }
      query.status = normalized;
    }

    const conversations = await Conversation.find(query)
      .populate('userId', 'name email role')
      .populate('supportTicketId', 'ticketId status priority')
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

module.exports = {
  getStats,
  listAllTickets,
  updateTicket,
  getTicketConversation,
  listAllConversations,
};
