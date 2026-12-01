/**
 * scripts/seedProducts.js — Seed Sample Product Catalog
 *
 * Idempotently upserts 20 products from server/data/products.json.
 * Generates 768-dim Gemini embeddings when GEMINI_API_KEY is configured.
 *
 * Usage: node scripts/seedProducts.js
 */

'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const { generateEmbedding, isEmbeddingConfigured } = require('../services/embeddingService');

async function seedProducts({ closeConnection = true } = {}) {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  const dataPath = path.join(__dirname, '..', 'data', 'products.json');
  const products = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const withEmbeddings = isEmbeddingConfigured();

  if (!withEmbeddings) {
    console.warn('[SeedProducts] ⚠️  GEMINI_API_KEY not configured — seeding products without embeddings (keyword fallback active).');
  }

  let count = 0;
  for (const item of products) {
    let embedding = [];
    if (withEmbeddings) {
      const embedText = `${item.name}. ${item.category}. ${item.description}. Tags: ${(item.tags || []).join(', ')}`;
      embedding = (await generateEmbedding(embedText)) || [];
    }

    const updateDoc = {
      ...item,
      inStock: typeof item.inStock === 'boolean' ? item.inStock : (item.stock || 0) > 0,
      ...(embedding.length > 0 ? { embedding } : {}),
    };

    await Product.findOneAndUpdate(
      { sku: item.sku },
      { $set: updateDoc },
      { upsert: true, new: true, runValidators: true }
    );
    count += 1;
  }

  console.log(`[SeedProducts] ✅ Seeded/updated ${count} products (embeddings: ${withEmbeddings ? 'yes' : 'skipped'})`);

  if (closeConnection) {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedProducts().catch((err) => {
    console.error('[SeedProducts] ❌ Error:', err.message);
    process.exit(1);
  });
}

module.exports = { seedProducts };
