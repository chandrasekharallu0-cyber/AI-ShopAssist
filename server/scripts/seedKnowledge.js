/**
 * scripts/seedKnowledge.js — Seed Store Knowledge Base Documents
 *
 * Reads policy & FAQ documents from server/data/knowledge/*.txt,
 * chunks them (~500 tokens, 50-token overlap), generates embeddings when
 * GEMINI_API_KEY is configured, and upserts into KnowledgeDocument.
 *
 * Usage: node scripts/seedKnowledge.js
 */

'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const { chunkText, generateEmbedding, isEmbeddingConfigured } = require('../services/embeddingService');

const KNOWLEDGE_FILES = [
  { filename: 'return_policy.txt', title: 'Return Policy', category: 'return_policy' },
  { filename: 'refund_policy.txt', title: 'Refund Policy', category: 'refund_policy' },
  { filename: 'shipping_policy.txt', title: 'Shipping Policy', category: 'shipping_policy' },
  { filename: 'warranty.txt', title: 'Warranty Policy', category: 'warranty' },
  { filename: 'faq.txt', title: 'Frequently Asked Questions', category: 'faq' },
];

async function seedKnowledge({ closeConnection = true } = {}) {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  const baseDir = path.join(__dirname, '..', 'data', 'knowledge');
  const withEmbeddings = isEmbeddingConfigured();

  if (!withEmbeddings) {
    console.warn('[SeedKnowledge] ⚠️  GEMINI_API_KEY not configured — seeding knowledge docs without embeddings (keyword fallback active).');
  }

  let docCount = 0;
  for (const meta of KNOWLEDGE_FILES) {
    const filePath = path.join(baseDir, meta.filename);
    const content = fs.readFileSync(filePath, 'utf8').trim();
    const rawChunks = chunkText(content, 500, 50);

    const chunks = [];
    for (let i = 0; i < rawChunks.length; i += 1) {
      const raw = rawChunks[i];
      let embedding = [];
      if (withEmbeddings) {
        embedding = (await generateEmbedding(`${meta.title}\n${raw.text}`)) || [];
      }
      chunks.push({
        chunkId: `${meta.category}_chunk_${i}`,
        text: raw.text,
        tokenCount: raw.tokenCount,
        embedding,
      });
    }

    await KnowledgeDocument.findOneAndUpdate(
      { category: meta.category, title: meta.title },
      {
        $set: {
          title: meta.title,
          category: meta.category,
          content,
          chunks,
          source: meta.filename,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    docCount += 1;
    console.log(`[SeedKnowledge] Ensured "${meta.title}" (${chunks.length} chunk(s))`);
  }

  console.log(`[SeedKnowledge] ✅ Seeded/updated ${docCount} knowledge documents`);

  if (closeConnection) {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedKnowledge().catch((err) => {
    console.error('[SeedKnowledge] ❌ Error:', err.message);
    process.exit(1);
  });
}

module.exports = { seedKnowledge, KNOWLEDGE_FILES };
