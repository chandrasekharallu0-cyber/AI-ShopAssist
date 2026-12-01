/**
 * scripts/createIndexes.js — Create MongoDB Atlas Vector Search Indexes
 *
 * Attempts to create vector search indexes on:
 * - products (`products_vector_index` on `embedding`, 768 dims, cosine)
 * - knowledgedocuments (`knowledge_vector_index` on `chunks.embedding`, 768 dims, cosine)
 *
 * If the cluster tier does not support programmatic search index creation,
 * prints the exact JSON definitions to create them in the Atlas UI.
 */

'use strict';

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const KnowledgeDocument = require('../models/KnowledgeDocument');

const INDEX_DEFINITIONS = [
  {
    collection: 'products',
    model: Product,
    name: 'products_vector_index',
    definition: {
      fields: [
        { type: 'vector', path: 'embedding', numDimensions: 3072, similarity: 'cosine' },
        { type: 'filter', path: 'category' },
        { type: 'filter', path: 'inStock' },
      ],
    },
  },
  {
    collection: 'knowledgedocuments',
    model: KnowledgeDocument,
    name: 'knowledge_vector_index',
    definition: {
      fields: [
        { type: 'vector', path: 'chunks.embedding', numDimensions: 3072, similarity: 'cosine' },
        { type: 'filter', path: 'category' },
      ],
    },
  },
];

async function createIndexes() {
  await connectDB();

  for (const idx of INDEX_DEFINITIONS) {
    try {
      await idx.model.collection.createSearchIndex({
        name: idx.name,
        type: 'vectorSearch',
        definition: idx.definition,
      });
      console.log(`[Indexes] ✅ Created/requested search index: ${idx.name}`);
    } catch (error) {
      console.warn(`[Indexes] ⚠️  Could not create "${idx.name}" programmatically: ${error.message}`);
      console.log(`[Indexes] Create "${idx.name}" on "${idx.collection}" in Atlas UI with:`);
      console.log(JSON.stringify(idx.definition, null, 2));
    }
  }

  await mongoose.connection.close();
}

if (require.main === module) {
  createIndexes().catch((err) => {
    console.error('[Indexes] ❌ Error:', err.message);
    process.exit(1);
  });
}

module.exports = { createIndexes, INDEX_DEFINITIONS };
