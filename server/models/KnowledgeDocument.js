/**
 * models/KnowledgeDocument.js — Store Knowledge Base Mongoose Schema
 *
 * Stores policy documents, FAQs, and general store information.
 * Each document is split into chunks, each with its own embedding vector
 * for semantic retrieval via MongoDB Atlas Vector Search.
 */

'use strict';

const mongoose = require('mongoose');

const chunkSchema = new mongoose.Schema(
  {
    chunkId: { type: String, required: true }, // e.g. "return_policy_chunk_0"
    text: { type: String, required: true },
    tokenCount: { type: Number, default: 0 },
    // 768-dimensional vector from Gemini text-embedding-004
    embedding: {
      type: [Number],
      default: [],
      select: false, // Exclude from normal queries
    },
  },
  { _id: false }
);

const knowledgeDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: [200, 'Title too long'],
    },
    category: {
      type: String,
      enum: {
        values: ['return_policy', 'refund_policy', 'shipping_policy', 'warranty', 'faq', 'general'],
        message: 'Invalid knowledge document category',
      },
      required: [true, 'Category is required'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Document content is required'],
    },
    chunks: [chunkSchema],
    source: {
      type: String, // filename or URL
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
// Note: category index is declared on the category field
// Atlas Vector Search index is created on chunks.embedding field
// Field: chunks.embedding, type: vector, dimensions: 768, similarity: cosine

const KnowledgeDocument = mongoose.model('KnowledgeDocument', knowledgeDocumentSchema);
module.exports = KnowledgeDocument;
