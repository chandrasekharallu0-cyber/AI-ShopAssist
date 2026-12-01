/**
 * routes/tickets.js — Support Ticket Routes
 *
 * - POST /api/tickets     — Create support ticket (authenticated user)
 * - GET  /api/tickets     — List customer's own support tickets
 * - GET  /api/tickets/:id — Get ticket by ID or ticketId (owner or support/admin)
 */

'use strict';

const express = require('express');
const router = express.Router();

const ticketController = require('../controllers/ticketController');
const { requireAuth } = require('../middleware/auth');
const { tickets: ticketRateLimiter } = require('../middleware/rateLimiter');
const { validate, schemas } = require('../middleware/validateRequest');

router.use(requireAuth);

router.post('/', ticketRateLimiter, validate(schemas.createTicket), ticketController.createTicket);
router.get('/', ticketController.listMyTickets);
router.get('/:id', ticketController.getTicket);

module.exports = router;
