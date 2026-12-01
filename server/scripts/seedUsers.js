/**
 * scripts/seedUsers.js — Seed Demo Accounts
 *
 * Creates idempotent demo users for testing and demonstration:
 * - customer1@demo.com (customer)
 * - customer2@demo.com (customer)
 * - agent@demo.com     (support)
 * - admin@demo.com     (admin)
 *
 * Usage: node scripts/seedUsers.js
 */

'use strict';

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'Demo1234!';

const DEMO_USERS = [
  {
    name: 'Aarav Sharma',
    email: 'customer1@demo.com',
    role: 'customer',
  },
  {
    name: 'Priya Nair',
    email: 'customer2@demo.com',
    role: 'customer',
  },
  {
    name: 'Rohan Verma',
    email: 'agent@demo.com',
    role: 'support',
  },
  {
    name: 'Admin User',
    email: 'admin@demo.com',
    role: 'admin',
  },
];

async function seedUsers({ closeConnection = true } = {}) {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  const passwordHash = await User.hashPassword(DEMO_PASSWORD);

  for (const demo of DEMO_USERS) {
    await User.findOneAndUpdate(
      { email: demo.email },
      {
        $setOnInsert: {
          name: demo.name,
          email: demo.email,
          passwordHash,
          role: demo.role,
        },
      },
      { upsert: true, new: true }
    );
    console.log(`[SeedUsers] Ensured ${demo.role}: ${demo.email}`);
  }

  if (closeConnection) {
    await mongoose.connection.close();
  }
  console.log('[SeedUsers] ✅ Demo users seeded successfully');
}

if (require.main === module) {
  seedUsers().catch((err) => {
    console.error('[SeedUsers] ❌ Error:', err.message);
    process.exit(1);
  });
}

module.exports = { seedUsers, DEMO_USERS };
