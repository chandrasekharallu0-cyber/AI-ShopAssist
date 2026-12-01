/**
 * routes/admin.js — Admin Routes
 *
 * Phase 3: Product & Knowledge management routes.
 * Phase 5–7: Order seed, stats, tickets, conversations.
 */

'use strict';

const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const knowledgeController = require('../controllers/knowledgeController');
const adminController = require('../controllers/adminController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validateRequest');

// Phase 3: Admin Product Management
router.post(
  '/products',
  requireAuth,
  requireRole('admin'),
  validate(schemas.createProduct),
  productController.createProduct
);
router.put(
  '/products/:id',
  requireAuth,
  requireRole('admin'),
  validate(schemas.updateProduct),
  productController.updateProduct
);

// Phase 3: Admin Knowledge Base Management
router.get('/knowledge', requireAuth, requireRole('admin'), knowledgeController.listKnowledge);
router.post(
  '/knowledge',
  requireAuth,
  requireRole('admin'),
  validate(schemas.createKnowledge),
  knowledgeController.createKnowledge
);
router.delete('/knowledge/:id', requireAuth, requireRole('admin'), knowledgeController.deleteKnowledge);

// Phase 6: Support Dashboard & Ticket Management
router.get('/stats', requireAuth, requireRole('support', 'admin'), adminController.getStats);
router.get('/tickets', requireAuth, requireRole('support', 'admin'), adminController.listAllTickets);
router.put(
  '/tickets/:id',
  requireAuth,
  requireRole('support', 'admin'),
  validate(schemas.updateTicket),
  adminController.updateTicket
);
router.get(
  '/tickets/:id/conversation',
  requireAuth,
  requireRole('support', 'admin'),
  adminController.getTicketConversation
);
router.get(
  '/conversations',
  requireAuth,
  requireRole('admin'),
  adminController.listAllConversations
);

module.exports = router;
