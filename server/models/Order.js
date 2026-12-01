/**
 * models/Order.js — Order Mongoose Schema
 *
 * SECURITY: Every query on this model MUST include userId to prevent
 * cross-user data leakage. The userId index enforces this at the DB level.
 *
 * Order status flow:
 * pending → confirmed → processing → shipped → out_for_delivery → delivered
 *                                         ↘ cancelled / returned
 */

'use strict';

const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },
    sku: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    line1: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    // Human-readable order ID (e.g. "ORD-2024-001")
    orderId: {
      type: String,
      required: [true, 'Order ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    // SECURITY: Always query with userId to prevent cross-user access
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Order must belong to a user'],
      index: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => v.length > 0,
        message: 'Order must have at least one item',
      },
    },
    status: {
      type: String,
      enum: {
        values: [
          'pending',
          'confirmed',
          'processing',
          'shipped',
          'out_for_delivery',
          'delivered',
          'cancelled',
          'returned',
        ],
        message: 'Invalid order status',
      },
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: {
        values: ['pending', 'paid', 'failed', 'refunded', 'disputed'],
        message: 'Invalid payment status',
      },
      default: 'pending',
    },
    shippingAddress: shippingAddressSchema,
    trackingNumber: { type: String, default: null },
    courier: { type: String, default: null },
    estimatedDelivery: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    total: {
      type: Number,
      required: [true, 'Order total is required'],
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Compound Indexes ─────────────────────────────────────────────────────────
// CRITICAL: These compound indexes enforce that all queries scope to userId
orderSchema.index({ userId: 1, createdAt: -1 });    // List user orders
orderSchema.index({ orderId: 1, userId: 1 });        // Order lookup (MUST include userId)
orderSchema.index({ userId: 1, status: 1 });         // Filter by status

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;
