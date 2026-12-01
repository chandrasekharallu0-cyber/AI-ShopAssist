/**
 * tools/searchStoreKnowledge.js — Controlled Store Knowledge Base Search Tool
 */

'use strict';

const vectorSearch = require('../services/vectorSearch');

/**
 * Searches verified store policy and FAQ documents.
 * @param {object} args
 * @param {string} args.query
 * @param {string} [args.category]
 */
async function searchStoreKnowledge({ query, category }) {
  if (!query || typeof query !== 'string' || !query.trim()) {
    return { found: false, chunks: [], sources: [], message: 'Empty search query.' };
  }

  const results = await vectorSearch.searchKnowledge(query.trim(), {
    limit: 4,
    category: category ? String(category).trim() : undefined,
    minScore: 0.3,
  });

  if (!results || results.length === 0) {
    return {
      found: false,
      chunks: [],
      sources: [],
      message: 'No relevant store policy or FAQ information found.',
    };
  }

  return {
    found: true,
    count: results.length,
    chunks: results.map((r) => ({
      title: r.title,
      category: r.category,
      text: r.text,
      score: r.score,
    })),
    sources: results.map((r) => ({
      documentId: r.documentId,
      chunkId: r.chunkId,
      title: r.title,
      score: r.score,
    })),
  };
}

module.exports = searchStoreKnowledge;
