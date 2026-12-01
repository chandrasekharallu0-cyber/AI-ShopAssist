/**
 * controllers/ticketController.js — Customer & Agent Support Ticket Controller
 *
 * - POST /api/tickets     — Create support ticket for authenticated user's conversation
 * - GET  /api/tickets     — List authenticated customer's own tickets
 * - GET  /api/tickets/:id — Get ticket by _id or ticketId (customer: own only; support/admin: any)
 */

'use strict';

const mongoose = require('mongoose');
const ticketService = require('../services/ticketService');

/**
 * POST /api/tickets
 */
async function createTicket(req, res, next) {
  try {
    const { conversationId, escalationReason, escalationCategory } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.',
      });
    }

    const result = await ticketService.createTicket({
      userId: req.user._id,
      conversationId,
      escalationReason,
      escalationCategory,
    });

    if (!result.created) {
      const statusCode = result.message?.includes('not found') ? 404 : 500;
      return res.status(statusCode).json({
        success: false,
        message: result.message || 'Failed to create support ticket.',
      });
    }

    return res.status(result.alreadyExisted ? 200 : 201).json({
      success: true,
      ticket: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tickets
 * Returns tickets belonging strictly to req.user._id.
 */
async function listMyTickets(req, res, next) {
  try {
    const tickets = await ticketService.listCustomerTickets(req.user._id);
    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tickets/:id
 * Customers can only view their own tickets; support/admin can view any ticket.
 */
async function getTicket(req, res, next) {
  try {
    const { id } = req.params;
    const isStaff = ['support', 'admin'].includes(req.user.role);
    const ticket = await ticketService.findTicketByIdentifier(
      id,
      isStaff ? null : req.user._id
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found.',
      });
    }

    return res.status(200).json({
      success: true,
      ticket: ticket.toObject ? ticket.toObject() : ticket,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createTicket,
  listMyTickets,
  getTicket,
};
