/**
 * controllers/knowledgeController.js — Store Knowledge Base Controller
 *
 * Implements:
 * - searchKnowledgeHandler: semantic/keyword search over policy/FAQ chunks
 * - listKnowledge: admin-only list of knowledge documents
 * - createKnowledge: admin-only upload, chunking, and embedding
 * - deleteKnowledge: admin-only document deletion
 */

'use strict';

const mongoose = require('mongoose');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const vectorSearch = require('../services/vectorSearch');
const { chunkText, generateEmbedding, isEmbeddingConfigured } = require('../services/embeddingService');

/**
 * GET /api/knowledge/search?q=...
 * Searches store policy & FAQ knowledge chunks.
 */
async function searchKnowledgeHandler(req, res, next) {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query parameter "q" is required.',
      });
    }

    const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 5));
    const category = req.query.category ? String(req.query.category).trim() : undefined;
    const minScore = req.query.minScore !== undefined ? Number(req.query.minScore) : 0.3;

    const results = await vectorSearch.searchKnowledge(q, {
      limit,
      category,
      minScore: Number.isFinite(minScore) ? minScore : 0.3,
    });

    return res.status(200).json({
      success: true,
      query: q,
      count: results.length,
      results,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/knowledge (or /api/admin/knowledge)
 * Admin-only: lists all knowledge documents (without raw embeddings).
 */
async function listKnowledge(req, res, next) {
  try {
    const documents = await KnowledgeDocument.find({})
      .select('-chunks.embedding')
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/knowledge (or /api/admin/knowledge)
 * Admin-only: ingests, chunks, and embeds a new knowledge document.
 */
async function createKnowledge(req, res, next) {
  try {
    const { title, category, content, source } = req.body;
    const rawChunks = chunkText(content, 500, 50);
    const withEmbeddings = isEmbeddingConfigured();

    const chunks = [];
    for (let i = 0; i < rawChunks.length; i += 1) {
      const raw = rawChunks[i];
      let embedding = [];
      if (withEmbeddings) {
        embedding = (await generateEmbedding(`${title}\n${raw.text}`).catch(() => null)) || [];
      }
      chunks.push({
        chunkId: `${category}_chunk_${Date.now()}_${i}`,
        text: raw.text,
        tokenCount: raw.tokenCount,
        embedding,
      });
    }

    const doc = await KnowledgeDocument.create({
      title,
      category,
      content,
      chunks,
      source: source || 'admin_upload',
      uploadedBy: req.user._id,
    });

    const clean = doc.toObject();
    clean.chunks = clean.chunks.map(({ embedding, ...rest }) => rest);

    return res.status(201).json({
      success: true,
      document: clean,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/knowledge/:id (or /api/admin/knowledge/:id)
 * Admin-only: deletes a knowledge document.
 */
async function deleteKnowledge(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid knowledge document ID format.',
      });
    }

    const deleted = await KnowledgeDocument.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Knowledge document not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Knowledge document deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  searchKnowledgeHandler,
  listKnowledge,
  createKnowledge,
  deleteKnowledge,
};
