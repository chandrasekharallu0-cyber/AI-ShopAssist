/**
 * tests/phase3.test.js — Phase 3 Product Catalog & Knowledge Base Tests
 *
 * Uses Node.js built-in test runner (`node --test tests`)
 */

'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const { chunkText } = require('../services/embeddingService');
const {
  cosineSimilarity,
  keywordScore,
  searchProducts,
  searchKnowledge,
} = require('../services/vectorSearch');
const Product = require('../models/Product');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const productController = require('../controllers/productController');
const knowledgeController = require('../controllers/knowledgeController');
const { validate, schemas } = require('../middleware/validateRequest');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Phase 3: Embedding, Chunking & Vector Search Helpers', () => {
  it('chunkText returns empty array for blank input and splits long text with overlap', () => {
    assert.deepEqual(chunkText(''), []);
    assert.deepEqual(chunkText('   '), []);

    const short = chunkText('Return policy allows returns within 14 days.');
    assert.equal(short.length, 1);
    assert.ok(short[0].tokenCount > 0);

    // Build a 600-word document and chunk at 200 tokens (~150 words) with 40-token overlap
    const words = Array.from({ length: 600 }, (_, i) => `word${i}`).join(' ');
    const chunks = chunkText(words, 200, 40);
    assert.ok(chunks.length >= 4);
    // Verify overlap between chunk 0 and chunk 1
    const lastWordOfFirst = chunks[0].text.split(' ').slice(-1)[0];
    assert.ok(chunks[1].text.includes(lastWordOfFirst));
  });

  it('cosineSimilarity computes accurate similarity and handles edge cases', () => {
    assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1);
    assert.equal(cosineSimilarity([1, 0, 0], [0, 1, 0]), 0);
    assert.equal(cosineSimilarity([], [1, 0]), 0);
    assert.equal(cosineSimilarity([0, 0], [1, 1]), 0);
  });

  it('keywordScore ranks relevant text higher than unrelated text', () => {
    const high = keywordScore('blue wireless headphones', 'SoundCore Midnight Blue Wireless Headphones ANC');
    const low = keywordScore('blue wireless headphones', 'Aluminum Laptop Stand Ergonomic');
    assert.ok(high > low);
    assert.equal(high, 1);
    assert.equal(low, 0);
  });
});

describe('Phase 3: Product Catalog & Search', () => {
  const originals = {};

  beforeEach(() => {
    originals.find = Product.find;
    originals.findOne = Product.findOne;
    originals.findById = Product.findById;
    originals.create = Product.create;
    originals.countDocuments = Product.countDocuments;
  });

  afterEach(() => {
    Product.find = originals.find;
    Product.findOne = originals.findOne;
    Product.findById = originals.findById;
    Product.create = originals.create;
    Product.countDocuments = originals.countDocuments;
  });

  it('searchProducts finds relevant products via keyword fallback and filters low scores', async () => {
    Product.find = () => ({
      select: () => ({
        lean: async () => [
          {
            _id: 'p1',
            sku: 'AUD-WLH-001',
            name: 'SoundCore Pulse Wireless Headphones',
            description: 'Midnight Blue wireless headphones',
            category: 'Audio',
            price: 3999,
            inStock: true,
            tags: ['wireless', 'headphones', 'blue'],
            embedding: [],
          },
          {
            _id: 'p2',
            sku: 'HOM-STD-016',
            name: 'AeroLift Laptop Stand',
            description: 'Aluminum stand',
            category: 'Home & Office',
            price: 1499,
            inStock: true,
            tags: ['laptop', 'stand'],
            embedding: [],
          },
        ],
      }),
    });

    const results = await searchProducts('blue wireless headphones', { minScore: 0.25 });
    assert.equal(results.length, 1);
    assert.equal(results[0].sku, 'AUD-WLH-001');
    assert.equal(results[0].embedding, undefined);

    const empty = await searchProducts('quantum teleportation device', { minScore: 0.25 });
    assert.equal(empty.length, 0);
  });

  it('searchProductsHandler returns 400 when q is missing', async () => {
    const req = { query: {} };
    const res = createMockRes();
    await productController.searchProductsHandler(req, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });

  it('getProductById handles SKU lookup, invalid format (400), and missing product (404)', async () => {
    // Invalid format
    let res = createMockRes();
    await productController.getProductById({ params: { id: 'bad!id@#' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);

    // Valid SKU not found
    Product.findOne = () => ({ lean: async () => null });
    res = createMockRes();
    await productController.getProductById({ params: { id: 'NON-EXIST-999' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 404);

    // Valid SKU found
    Product.findOne = () => ({ lean: async () => ({ sku: 'AUD-WLH-001', name: 'Headphones' }) });
    res = createMockRes();
    await productController.getProductById({ params: { id: 'aud-wlh-001' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.product.sku, 'AUD-WLH-001');
  });

  it('createProduct returns 409 on duplicate SKU and 201 on valid creation', async () => {
    Product.findOne = () => ({ lean: async () => ({ _id: 'existing' }) });
    let res = createMockRes();
    await productController.createProduct(
      { body: { sku: 'AUD-WLH-001', name: 'Test', category: 'Audio', price: 100 } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 409);

    Product.findOne = () => ({ lean: async () => null });
    Product.create = async (doc) => ({
      ...doc,
      _id: 'new-prod-id',
      toObject() {
        return { ...this };
      },
    });
    res = createMockRes();
    await productController.createProduct(
      { body: { sku: 'NEW-SKU-1', name: 'New Item', category: 'Audio', price: 999, stock: 5 } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.product.inStock, true);
    assert.equal(res.body.product.embedding, undefined);
  });
});

describe('Phase 3: Store Knowledge Base & Validation', () => {
  const originals = {};

  beforeEach(() => {
    originals.find = KnowledgeDocument.find;
    originals.create = KnowledgeDocument.create;
    originals.findByIdAndDelete = KnowledgeDocument.findByIdAndDelete;
  });

  afterEach(() => {
    KnowledgeDocument.find = originals.find;
    KnowledgeDocument.create = originals.create;
    KnowledgeDocument.findByIdAndDelete = originals.findByIdAndDelete;
  });

  it('searchKnowledge returns grounded policy chunks and excludes unrelated queries', async () => {
    KnowledgeDocument.find = () => ({
      select: () => ({
        lean: async () => [
          {
            _id: 'k1',
            title: 'Return Policy',
            category: 'return_policy',
            chunks: [
              {
                chunkId: 'return_policy_chunk_0',
                text: 'Customers may initiate a return within 14 calendar days from delivery.',
                embedding: [],
              },
            ],
          },
        ],
      }),
    });

    const hits = await searchKnowledge('return policy 14 days', { minScore: 0.3 });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].category, 'return_policy');

    const misses = await searchKnowledge('cryptocurrency mining', { minScore: 0.3 });
    assert.equal(misses.length, 0);
  });

  it('createKnowledge chunks content and attaches uploadedBy', async () => {
    KnowledgeDocument.create = async (doc) => ({
      ...doc,
      _id: 'k-new-1',
      toObject() {
        return { ...this };
      },
    });

    const req = {
      body: {
        title: 'Store FAQ',
        category: 'faq',
        content: 'We ship all across India within 2 to 7 business days with free shipping above INR 999.',
      },
      user: { _id: 'admin-123' },
    };
    const res = createMockRes();
    await knowledgeController.createKnowledge(req, res, (e) => { throw e; });

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.document.chunks.length >= 1);
    assert.equal(res.body.document.uploadedBy, 'admin-123');
    assert.equal(res.body.document.chunks[0].embedding, undefined);
  });

  it('deleteKnowledge validates ObjectId format and handles 404', async () => {
    let res = createMockRes();
    await knowledgeController.deleteKnowledge({ params: { id: 'not-an-id' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);

    KnowledgeDocument.findByIdAndDelete = () => ({ lean: async () => null });
    res = createMockRes();
    await knowledgeController.deleteKnowledge(
      { params: { id: '507f1f77bcf86cd799439011' } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 404);
  });

  it('Joi validation rejects invalid product and knowledge payloads with 400', () => {
    const productMw = validate(schemas.createProduct);
    let res = createMockRes();
    let nextCalled = false;
    productMw({ body: { name: 'Missing SKU and Price' } }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 400);
    assert.equal(nextCalled, false);

    const knowledgeMw = validate(schemas.createKnowledge);
    res = createMockRes();
    knowledgeMw({ body: { title: 'Short', category: 'invalid_cat', content: 'too short' } }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 400);
    assert.equal(nextCalled, false);
  });
});
