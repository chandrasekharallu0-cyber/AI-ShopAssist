/**
 * routes/chat.js — Chat & Conversation Routes
 *
 * - POST /api/chat                     — Send message to AI agent
 * - GET  /api/chat/conversations       — List user's conversations
 * - GET  /api/chat/conversations/:id   — Get full conversation history
 * - POST /api/chat/conversations/:id/close — Close conversation
 */

'use strict';

const express = require('express');
const router = express.Router();

const chatController = require('../controllers/chatController');
const { requireAuth } = require('../middleware/auth');
const { chat: chatRateLimiter } = require('../middleware/rateLimiter');
const { promptGuard } = require('../middleware/promptGuard');
const { validate, schemas } = require('../middleware/validateRequest');

router.use(requireAuth);

router.post('/', chatRateLimiter, validate(schemas.chatMessage), promptGuard, chatController.sendMessage);
router.get('/conversations', chatController.getConversations);
router.get('/conversations/:id', chatController.getConversation);
router.post('/conversations/:id/close', chatController.closeConversation);

module.exports = router;
