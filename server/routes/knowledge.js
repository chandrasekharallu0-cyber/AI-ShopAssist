/**
 * routes/knowledge.js — Store Knowledge Base Routes
 *
 * - GET    /api/knowledge/search — Semantic/keyword knowledge search (authenticated)
 * - GET    /api/knowledge        — List all knowledge documents (admin only)
 * - POST   /api/knowledge        — Upload/ingest knowledge document (admin only)
 * - DELETE /api/knowledge/:id    — Delete knowledge document (admin only)
 */

'use strict';

const express = require('express');
const router = express.Router();

const knowledgeController = require('../controllers/knowledgeController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validateRequest');

router.get('/search', requireAuth, knowledgeController.searchKnowledgeHandler);

router.get('/', requireAuth, requireRole('admin'), knowledgeController.listKnowledge);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(schemas.createKnowledge),
  knowledgeController.createKnowledge
);

router.delete('/:id', requireAuth, requireRole('admin'), knowledgeController.deleteKnowledge);

module.exports = router;
