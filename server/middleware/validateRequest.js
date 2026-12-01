/**
 * middleware/validateRequest.js — Joi Input Validation Middleware
 *
 * Factory function that validates req.body against a Joi schema.
 * Returns 400 with field-level errors on validation failure.
 * Prevents malformed data from reaching controllers.
 */

'use strict';

const Joi = require('joi');

/**
 * @param {Joi.ObjectSchema} schema - Joi schema to validate against
 * @param {'body'|'query'|'params'} [target='body'] - which part of req to validate
 */
function validate(schema, target = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,       // Return all errors, not just the first
      stripUnknown: true,      // Remove unknown fields (security)
      convert: true,           // Type coercion (string "123" → number 123)
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/['"]/g, ''),
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors,
      });
    }

    // Replace req[target] with the validated/sanitized value
    req[target] = value;
    next();
  };
}

// ─── Shared Validation Schemas ────────────────────────────────────────────────

const schemas = {
  register: Joi.object({
    name: Joi.string().trim().min(2).max(50).required(),
    email: Joi.string().email().lowercase().trim().required(),
    password: Joi.string()
      .min(8)
      .max(72)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .required()
      .messages({
        'string.pattern.base':
          'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      }),
  }),

  login: Joi.object({
    email: Joi.string().email().lowercase().trim().required(),
    password: Joi.string().required(),
  }),

  chatMessage: Joi.object({
    message: Joi.string().trim().min(1).max(2000).required(),
    conversationId: Joi.string().optional().allow(null, ''),
  }),

  createTicket: Joi.object({
    conversationId: Joi.string().required(),
    escalationReason: Joi.string().min(10).max(500).required(),
    escalationCategory: Joi.string()
      .valid(
        'missing_knowledge',
        'refund_dispute',
        'payment_failure',
        'damaged_product',
        'missing_order',
        'user_requested',
        'repeated_failure',
        'sensitive_complaint',
        'unauthorized_order'
      )
      .required(),
  }),

  updateTicket: Joi.object({
    status: Joi.string()
      .valid('open', 'in_progress', 'waiting_customer', 'resolved', 'closed')
      .optional(),
    assignedTo: Joi.string().optional(),
    resolution: Joi.string().max(2000).optional(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional(),
  }),

  createProduct: Joi.object({
    sku: Joi.string().trim().uppercase().min(3).max(40).required(),
    name: Joi.string().trim().min(2).max(200).required(),
    description: Joi.string().trim().max(2000).allow('').optional(),
    category: Joi.string().trim().min(2).max(80).required(),
    price: Joi.number().min(0).required(),
    currency: Joi.string().valid('INR', 'USD', 'EUR').default('INR'),
    stock: Joi.number().integer().min(0).default(0),
    inStock: Joi.boolean().optional(),
    images: Joi.array().items(Joi.string().uri()).optional(),
    tags: Joi.array().items(Joi.string().trim()).optional(),
    specifications: Joi.object().pattern(Joi.string(), Joi.string()).optional(),
  }),

  updateProduct: Joi.object({
    name: Joi.string().trim().min(2).max(200).optional(),
    description: Joi.string().trim().max(2000).allow('').optional(),
    category: Joi.string().trim().min(2).max(80).optional(),
    price: Joi.number().min(0).optional(),
    currency: Joi.string().valid('INR', 'USD', 'EUR').optional(),
    stock: Joi.number().integer().min(0).optional(),
    inStock: Joi.boolean().optional(),
    images: Joi.array().items(Joi.string().uri()).optional(),
    tags: Joi.array().items(Joi.string().trim()).optional(),
    specifications: Joi.object().pattern(Joi.string(), Joi.string()).optional(),
  }).min(1),

  createKnowledge: Joi.object({
    title: Joi.string().trim().min(2).max(200).required(),
    category: Joi.string()
      .valid('return_policy', 'refund_policy', 'shipping_policy', 'warranty', 'faq', 'general')
      .required(),
    content: Joi.string().trim().min(20).max(50000).required(),
    source: Joi.string().trim().max(200).optional(),
  }),
};

module.exports = { validate, schemas };
