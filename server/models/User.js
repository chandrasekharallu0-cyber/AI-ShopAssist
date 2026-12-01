/**
 * models/User.js — User Mongoose Schema
 *
 * Roles:
 * - customer: regular user who chats with the AI
 * - support: human support agent who handles escalated tickets
 * - admin: full access, manages products, knowledge base, analytics
 */

'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name must be at most 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false, // Never return password in queries by default
    },
    role: {
      type: String,
      enum: {
        values: ['customer', 'support', 'admin'],
        message: 'Role must be customer, support, or admin',
      },
      default: 'customer',
    },
    // Track suspicious activity (prompt injection attempts, etc.)
    suspiciousActivityCount: {
      type: Number,
      default: 0,
    },
    flaggedForReview: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
// Note: email index is already created by `unique: true` on the field
userSchema.index({ role: 1 });

// ─── Instance Methods ─────────────────────────────────────────────────────────

/**
 * Compares a plain-text password against the stored hash.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// ─── Static Methods ───────────────────────────────────────────────────────────

/**
 * Hashes a plain-text password.
 * @param {string} password
 * @returns {Promise<string>} bcrypt hash
 */
userSchema.statics.hashPassword = async function (password) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

// ─── Pre-save Hook ────────────────────────────────────────────────────────────

userSchema.pre('save', async function (next) {
  // Only hash if password was directly set (not applicable here since we
  // store pre-hashed passwords, but kept for safety)
  if (!this.isModified('passwordHash')) return next();
  next();
});

// ─── JSON Serialization ───────────────────────────────────────────────────────

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash; // Never expose password hash in API responses
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);
module.exports = User;
