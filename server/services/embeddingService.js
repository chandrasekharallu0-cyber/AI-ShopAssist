/**
 * services/embeddingService.js — Text Chunking & Gemini Embedding Service
 *
 * Uses Gemini `text-embedding-004` (768-dimensional vectors).
 * Provides:
 * - isEmbeddingConfigured(): checks whether a real GEMINI_API_KEY is present
 * - generateEmbedding(text): generates a 768-dim embedding vector (or null if unconfigured)
 * - chunkText(text, maxWords, overlapWords): splits documents into overlapping chunks
 */

'use strict';

const { getEmbeddingModel } = require('../config/gemini');

/**
 * Returns true if GEMINI_API_KEY is configured and not a placeholder.
 * @returns {boolean}
 */
function isEmbeddingConfigured() {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && !key.startsWith('REPLACE_WITH') && key !== 'AIza...your_key_here');
}

/**
 * Generates a 768-dimensional embedding vector using Gemini text-embedding-004.
 * Returns null if GEMINI_API_KEY is not configured.
 *
 * @param {string} text
 * @returns {Promise<number[]|null>}
 */
async function generateEmbedding(text) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return null;
  }

  if (!isEmbeddingConfigured()) {
    return null;
  }

  const model = getEmbeddingModel();
  const result = await model.embedContent(text.trim());
  return result?.embedding?.values || null;
}

/**
 * Splits a document into overlapping chunks (~500 tokens / ~375 words by default).
 * Uses word-based approximation (1 token ≈ 0.75 words) to avoid heavy tokenizer deps.
 *
 * @param {string} text
 * @param {number} [maxTokens=500]
 * @param {number} [overlapTokens=50]
 * @returns {Array<{ text: string, tokenCount: number }>}
 */
function chunkText(text, maxTokens = 500, overlapTokens = 50) {
  if (!text || typeof text !== 'string') return [];

  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const maxWords = Math.max(50, Math.floor(maxTokens * 0.75));
  const overlapWords = Math.min(Math.floor(overlapTokens * 0.75), Math.floor(maxWords / 2));

  const words = normalized.split(/\s+/);
  if (words.length <= maxWords) {
    return [
      {
        text: normalized,
        tokenCount: Math.ceil(words.length / 0.75),
      },
    ];
  }

  const chunks = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + maxWords, words.length);
    const slice = words.slice(start, end).join(' ');
    chunks.push({
      text: slice,
      tokenCount: Math.ceil((end - start) / 0.75),
    });

    if (end >= words.length) break;
    start = end - overlapWords;
  }

  return chunks;
}

module.exports = {
  isEmbeddingConfigured,
  generateEmbedding,
  chunkText,
};
