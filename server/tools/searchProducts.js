/**
 * tools/searchProducts.js — Controlled Product Search Tool
 */

'use strict';

const vectorSearch = require('../services/vectorSearch');

/**
 * Searches the verified product catalog.
 * @param {object} args
 * @param {string} args.query
 * @param {string} [args.category]
 * @param {boolean} [args.inStockOnly]
 */
async function searchProducts({ query, category, inStockOnly = false }) {
  if (!query || typeof query !== 'string' || !query.trim()) {
    return { found: false, products: [], message: 'Empty search query.' };
  }

  const results = await vectorSearch.searchProducts(query.trim(), {
    limit: 5,
    category: category ? String(category).trim() : undefined,
    inStockOnly: Boolean(inStockOnly),
  });

  if (!results || results.length === 0) {
    return {
      found: false,
      products: [],
      message: 'No matching products found in the store catalog.',
    };
  }

  return {
    found: true,
    count: results.length,
    products: results.map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category,
      price: p.price,
      currency: p.currency || 'INR',
      inStock: p.inStock,
      stock: p.stock,
      description: p.description,
      specifications: p.specifications,
      score: p.score,
    })),
  };
}

module.exports = searchProducts;
