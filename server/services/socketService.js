/**
 * services/socketService.js — Socket.IO Real-Time Event Handling
 *
 * Handles:
 * - Human support agents joining a conversation room
 * - Human agents sending messages to customers
 * - Ticket status updates broadcast
 *
 * Socket rooms are keyed by conversationId to scope messages correctly.
 */

'use strict';

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const SupportTicket = require('../models/SupportTicket');

/**
 * Authenticates a Socket.IO connection using a JWT cookie or handshake auth token.
 * @param {object} socket
 * @returns {object|null} Decoded user or null
 */
async function authenticateSocket(socket) {
  try {
    // Try cookie first, then handshake auth token
    let token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.cookie
        ?.split(';')
        ?.find((c) => c.trim().startsWith('token='))
        ?.split('=')[1];

    if (!token) return null;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash').lean();
    return user || null;
  } catch {
    return null;
  }
}

/**
 * Initializes Socket.IO event handlers with handshake authentication.
 * @param {import('socket.io').Server} io
 */
function initialize(io) {
  // Handshake authentication middleware — rejects unauthenticated sockets before connect
  io.use(async (socket, next) => {
    const user = await authenticateSocket(socket);
    if (!user) {
      return next(new Error('Authentication required'));
    }
    socket.user = user;
    return next();
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    console.log(`[Socket] User connected: ${user.email} (${socket.id})`);

    // ── Join Conversation Room ──────────────────────────────────────────────
    socket.on('join_conversation', async (payload) => {
      const conversationId = payload?.conversationId;
      if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
        socket.emit('error', { message: 'Invalid conversation ID' });
        return;
      }

      // Verify the user has access to this conversation
      const conversation = await Conversation.findById(conversationId).lean();
      if (!conversation) {
        socket.emit('error', { message: 'Conversation not found' });
        return;
      }

      const isOwner = conversation.userId.toString() === user._id.toString();
      const isAgent = ['support', 'admin'].includes(user.role);

      if (!isOwner && !isAgent) {
        socket.emit('error', { message: 'Access denied to this conversation' });
        return;
      }

      socket.join(`conversation:${conversationId}`);

      // If a support agent joins, notify the customer
      if (isAgent) {
        socket.to(`conversation:${conversationId}`).emit('agent_joined', {
          agentName: user.name,
          message: `${user.name} from our support team has joined the conversation.`,
          timestamp: new Date().toISOString(),
        });
      }
    });

    // ── Human Agent Sends Message ───────────────────────────────────────────
    socket.on('human_message', async (payload) => {
      const conversationId = payload?.conversationId;
      const content = payload?.content;

      if (!['support', 'admin'].includes(user.role)) {
        socket.emit('error', { message: 'Only support agents can send human messages' });
        return;
      }

      if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
        socket.emit('error', { message: 'Invalid conversation ID' });
        return;
      }

      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        socket.emit('error', { message: 'Invalid message' });
        return;
      }

      // Limit message length
      if (content.length > 2000) {
        socket.emit('error', { message: 'Message too long (max 2000 characters)' });
        return;
      }

      try {
        const conversation = await Conversation.findById(conversationId)
          .select('_id supportTicketId')
          .lean();
        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        // If a support ticket is assigned to a specific agent, only that assignee or an admin may reply
        if (user.role === 'support' && conversation.supportTicketId) {
          const ticket = await SupportTicket.findById(conversation.supportTicketId)
            .select('assignedTo')
            .lean();
          if (ticket?.assignedTo && ticket.assignedTo.toString() !== user._id.toString()) {
            socket.emit('error', { message: 'This ticket is assigned to another support agent' });
            return;
          }
        }

        // Save the human agent's message to the database
        const message = await Message.create({
          conversationId,
          userId: user._id,
          role: 'human_agent',
          content: content.trim(),
          timestamp: new Date(),
        });

        const messagePayload = {
          _id: message._id,
          role: 'human_agent',
          content: message.content,
          agentName: user.name,
          timestamp: message.timestamp,
        };

        // Broadcast to everyone in the conversation room (including the sender)
        io.to(`conversation:${conversationId}`).emit('message', messagePayload);
      } catch (error) {
        console.error('[Socket] Error saving human message:', error.message);
        socket.emit('error', { message: 'Failed to send message. Please try again.' });
      }
    });

    // ── Disconnect ──────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${user.email} (${socket.id})`);
    });
  });

  console.log('[Socket] Socket.IO service initialized');
}

module.exports = { initialize, authenticateSocket };
