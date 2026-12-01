/**
 * scripts/seedOrders.js — Seed Sample Orders for Demo Customers
 *
 * Idempotently upserts 10 demo orders across customer1@demo.com and customer2@demo.com.
 * Requires demo users (seedUsers.js) to exist in MongoDB.
 *
 * Usage: node scripts/seedOrders.js
 */

'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function seedOrders({ closeConnection = true } = {}) {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  const ordersPath = path.join(__dirname, '..', 'data', 'orders.json');
  const rawOrders = JSON.parse(fs.readFileSync(ordersPath, 'utf8'));

  const users = await User.find({
    email: { $in: ['customer1@demo.com', 'customer2@demo.com'] },
  }).lean();
  const userByEmail = new Map(users.map((u) => [u.email, u._id]));

  const products = await Product.find({}).select('_id sku').lean();
  const productBySku = new Map(products.map((p) => [p.sku, p._id]));

  let count = 0;
  for (const raw of rawOrders) {
    const userId = userByEmail.get(raw.customerEmail);
    if (!userId) {
      console.warn(`[SeedOrders] ⚠️  Skipping ${raw.orderId}: user ${raw.customerEmail} not found (run seedUsers.js first).`);
      continue;
    }

    const items = raw.items.map((item) => ({
      productId: productBySku.get(item.sku) || undefined,
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      price: item.price,
    }));

    const orderDoc = {
      orderId: raw.orderId,
      userId,
      items,
      status: raw.status,
      paymentStatus: raw.paymentStatus,
      shippingAddress: raw.shippingAddress,
      trackingNumber: raw.trackingNumber || null,
      courier: raw.courier || null,
      estimatedDelivery:
        typeof raw.estimatedDeliveryOffsetDays === 'number'
          ? addDays(raw.estimatedDeliveryOffsetDays)
          : null,
      deliveredAt:
        typeof raw.deliveredOffsetDays === 'number'
          ? addDays(raw.deliveredOffsetDays)
          : null,
      total: raw.total,
    };

    await Order.findOneAndUpdate(
      { orderId: raw.orderId },
      { $set: orderDoc },
      { upsert: true, new: true, runValidators: true }
    );
    count += 1;
  }

  console.log(`[SeedOrders] ✅ Seeded/updated ${count} demo orders`);

  if (closeConnection) {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedOrders().catch((err) => {
    console.error('[SeedOrders] ❌ Error:', err.message);
    process.exit(1);
  });
}

module.exports = { seedOrders };
