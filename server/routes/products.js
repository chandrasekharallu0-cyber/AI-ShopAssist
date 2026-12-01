/**
 * routes/products.js — Product Catalog & Search Routes
 *
 * - GET  /api/products        — List/filter products (authenticated)
 * - GET  /api/products/search — Semantic/keyword product search (authenticated)
 * - GET  /api/products/:id    — Get product by ID or SKU (authenticated)
 * - POST /api/products        — Create product (admin only)
 * - PUT  /api/products/:id    — Update product (admin only)
 */

'use strict';

const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validateRequest');

router.get('/', requireAuth, productController.listProducts);
router.get('/search', requireAuth, productController.searchProductsHandler);
router.get('/:id', requireAuth, productController.getProductById);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(schemas.createProduct),
  productController.createProduct
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate(schemas.updateProduct),
  productController.updateProduct
);

module.exports = router;
