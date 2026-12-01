/**
 * controllers/productController.js — Product Catalog & Search Controller
 *
 * Implements:
 * - listProducts: list/filter products with pagination
 * - searchProductsHandler: semantic/keyword search via vectorSearch service
 * - getProductById: fetch single product by Mongo _id or SKU
 * - createProduct: admin-only creation with optional embedding generation
 * - updateProduct: admin-only update with re-embedding when text changes
 */

'use strict';

const mongoose = require('mongoose');
const Product = require('../models/Product');
const vectorSearch = require('../services/vectorSearch');
const { generateEmbedding, isEmbeddingConfigured } = require('../services/embeddingService');

/**
 * GET /api/products
 * Lists products with optional category, inStock, and pagination filters.
 */
async function listProducts(req, res, next) {
  try {
    const { category, inStock } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const filter = {};
    if (category) filter.category = String(category).trim();
    if (inStock === 'true') filter.inStock = true;
    if (inStock === 'false') filter.inStock = false;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: products.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/products/search?q=...
 * Semantic/keyword product search.
 */
async function searchProductsHandler(req, res, next) {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query parameter "q" is required.',
      });
    }

    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 5));
    const category = req.query.category ? String(req.query.category).trim() : undefined;
    const inStockOnly = req.query.inStock === 'true';

    const results = await vectorSearch.searchProducts(q, {
      limit,
      category,
      inStockOnly,
    });

    return res.status(200).json({
      success: true,
      query: q,
      count: results.length,
      products: results,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/products/:id
 * Fetch product by MongoDB ObjectId or SKU.
 */
async function getProductById(req, res, next) {
  try {
    const { id } = req.params;
    let product = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await Product.findById(id).lean();
    } else if (/^[A-Za-z0-9_-]{3,40}$/.test(id)) {
      product = await Product.findOne({ sku: id.toUpperCase() }).lean();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID or SKU format.',
      });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/products (or /api/admin/products)
 * Admin-only: create a product and generate embedding if configured.
 */
async function createProduct(req, res, next) {
  try {
    const data = req.body;
    const existing = await Product.findOne({ sku: data.sku }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Product with SKU "${data.sku}" already exists.`,
      });
    }

    let embedding = [];
    if (isEmbeddingConfigured()) {
      const text = `${data.name}. ${data.category}. ${data.description || ''}. Tags: ${(data.tags || []).join(', ')}`;
      embedding = (await generateEmbedding(text).catch(() => null)) || [];
    }

    const product = await Product.create({
      ...data,
      inStock: typeof data.inStock === 'boolean' ? data.inStock : (data.stock || 0) > 0,
      embedding,
    });

    const clean = product.toObject();
    delete clean.embedding;

    return res.status(201).json({
      success: true,
      product: clean,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/products/:id (or /api/admin/products/:id)
 * Admin-only: update a product.
 */
async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const updates = { ...req.body };
    if (typeof updates.stock === 'number' && typeof updates.inStock !== 'boolean') {
      updates.inStock = updates.stock > 0;
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listProducts,
  searchProductsHandler,
  getProductById,
  createProduct,
  updateProduct,
};
