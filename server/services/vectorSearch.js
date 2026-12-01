/**
 * services/vectorSearch.js — Semantic & Fallback Search Service
 *
 * Primary path: MongoDB Atlas Vector Search ($vectorSearch) when embeddings
 * and Atlas Vector Search indexes are available.
 *
 * Fallback path:
 * 1. In-memory cosine similarity over stored embeddings (when Atlas Vector Search
 *    index is unavailable, e.g., local/M0 tier without search index)
 * 2. Keyword/token relevance scoring (when GEMINI_API_KEY is not configured yet)
 */

'use strict';

const Product = require('../models/Product');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const { generateEmbedding } = require('./embeddingService');

/**
 * Computes cosine similarity between two numeric vectors.
 * Returns 0 for invalid or zero-magnitude vectors.
 *
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number} Similarity in [-1, 1]
 */
function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Simple normalized keyword relevance score in [0, 1].
 * Used as fallback when embeddings are not available.
 *
 * @param {string} query
 * @param {string} targetText
 * @returns {number}
 */
function keywordScore(query, targetText) {
  if (!query || !targetText) return 0;
  const stopWords = new Set(['the', 'is', 'are', 'a', 'an', 'of', 'to', 'in', 'for', 'on', 'with', 'do', 'you', 'what', 'how', 'my', 'i']);
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !stopWords.has(t));

  if (tokens.length === 0) return 0;

  const haystack = targetText.toLowerCase();
  let matched = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) {
      matched += 1;
    }
  }

  return matched / tokens.length;
}

/**
 * Searches products using Atlas Vector Search, in-memory cosine similarity, or keyword fallback.
 *
 * @param {string} query
 * @param {object} [options]
 * @param {number} [options.limit=5]
 * @param {string} [options.category]
 * @param {boolean} [options.inStockOnly=false]
 * @param {number} [options.minScore=0.25]
 * @returns {Promise<Array<object>>}
 */
async function searchProducts(query, { limit = 5, category, inStockOnly = false, minScore = 0.25 } = {}) {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 5), 20);
  const queryEmbedding = await generateEmbedding(query).catch(() => null);

  // 1. Try MongoDB Atlas Vector Search if we have a query embedding
  if (queryEmbedding) {
    try {
      const filter = {};
      if (category) filter.category = category;
      if (inStockOnly) filter.inStock = true;

      const pipeline = [
        {
          $vectorSearch: {
            index: 'products_vector_index',
            path: 'embedding',
            queryVector: queryEmbedding,
            numCandidates: 100,
            limit: safeLimit,
            ...(Object.keys(filter).length > 0 ? { filter } : {}),
          },
        },
        {
          $project: {
            sku: 1,
            name: 1,
            description: 1,
            category: 1,
            price: 1,
            currency: 1,
            stock: 1,
            inStock: 1,
            tags: 1,
            specifications: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ];

      const results = await Product.aggregate(pipeline);
      if (results.length > 0) {
        return results.filter((r) => r.score >= minScore);
      }
    } catch {
      // Atlas Vector Search index may not exist yet — fall through to fallback
    }
  }

  // 2. Fallback: load matching products and score via cosine similarity or keywords
  const dbQuery = {};
  if (category) dbQuery.category = category;
  if (inStockOnly) dbQuery.inStock = true;

  const products = await Product.find(dbQuery).select('+embedding').lean();

  const scored = products
    .map((p) => {
      let score = 0;
      if (queryEmbedding && Array.isArray(p.embedding) && p.embedding.length > 0) {
        score = cosineSimilarity(queryEmbedding, p.embedding);
      } else {
        const text = `${p.name} ${p.description || ''} ${p.category || ''} ${(p.tags || []).join(' ')}`;
        score = keywordScore(query, text);
      }
      const { embedding, ...clean } = p;
      return { ...clean, score: Number(score.toFixed(4)) };
    })
    .filter((p) => p.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, safeLimit);

  return scored;
}

/**
 * Searches store knowledge chunks using Atlas Vector Search, cosine similarity, or keyword fallback.
 *
 * @param {string} query
 * @param {object} [options]
 * @param {number} [options.limit=5]
 * @param {string} [options.category]
 * @param {number} [options.minScore=0.3]
 * @returns {Promise<Array<object>>}
 */
async function searchKnowledge(query, { limit = 5, category, minScore = 0.3 } = {}) {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 5), 10);
  const queryEmbedding = await generateEmbedding(query).catch(() => null);

  // 1. Try MongoDB Atlas Vector Search if we have a query embedding
  if (queryEmbedding) {
    try {
      const pipeline = [
        {
          $vectorSearch: {
            index: 'knowledge_vector_index',
            path: 'chunks.embedding',
            queryVector: queryEmbedding,
            numCandidates: 100,
            limit: safeLimit,
            ...(category ? { filter: { category } } : {}),
          },
        },
        {
          $project: {
            title: 1,
            category: 1,
            source: 1,
            chunks: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ];

      const docs = await KnowledgeDocument.aggregate(pipeline);
      if (docs.length > 0) {
        const mapped = [];
        for (const doc of docs) {
          if (doc.score < minScore) continue;
          const bestChunk = doc.chunks?.[0];
          if (bestChunk) {
            mapped.push({
              documentId: doc._id,
              title: doc.title,
              category: doc.category,
              chunkId: bestChunk.chunkId,
              text: bestChunk.text,
              score: Number(doc.score.toFixed(4)),
            });
          }
        }
        if (mapped.length > 0) return mapped.slice(0, safeLimit);
      }
    } catch {
      // Atlas Vector Search index may not exist yet — fall through
    }
  }

  // 2. Fallback: score chunks in-memory
  const dbQuery = category ? { category } : {};
  const docs = await KnowledgeDocument.find(dbQuery).select('+chunks.embedding').lean();

  const candidates = [];
  for (const doc of docs) {
    for (const chunk of doc.chunks || []) {
      let score = 0;
      if (queryEmbedding && Array.isArray(chunk.embedding) && chunk.embedding.length > 0) {
        score = cosineSimilarity(queryEmbedding, chunk.embedding);
      } else {
        score = keywordScore(query, `${doc.title} ${doc.category} ${chunk.text}`);
      }

      if (score >= minScore) {
        candidates.push({
          documentId: doc._id,
          title: doc.title,
          category: doc.category,
          chunkId: chunk.chunkId,
          text: chunk.text,
          score: Number(score.toFixed(4)),
        });
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, safeLimit);
}

module.exports = {
  cosineSimilarity,
  keywordScore,
  searchProducts,
  searchKnowledge,
};
