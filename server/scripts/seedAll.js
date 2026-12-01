/**
 * scripts/seedAll.js — Run All Seed Scripts in Order
 *
 * Seeds demo users, products, knowledge documents, and demo orders
 * using a single MongoDB Atlas connection.
 *
 * Usage: node scripts/seedAll.js
 */

'use strict';

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { seedUsers } = require('./seedUsers');
const { seedProducts } = require('./seedProducts');
const { seedKnowledge } = require('./seedKnowledge');
const { seedOrders } = require('./seedOrders');

async function seedAll() {
  await connectDB();
  await seedUsers({ closeConnection: false });
  await seedProducts({ closeConnection: false });
  await seedKnowledge({ closeConnection: false });
  await seedOrders({ closeConnection: false });
  await mongoose.connection.close();
  console.log('[SeedAll] ✅ All demo data seeded successfully');
}

if (require.main === module) {
  seedAll().catch((err) => {
    console.error('[SeedAll] ❌ Error:', err.message);
    process.exit(1);
  });
}

module.exports = { seedAll };
