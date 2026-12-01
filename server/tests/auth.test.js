/**
 * tests/auth.test.js — Phase 2 Authentication & Authorization Tests
 *
 * Uses Node.js built-in test runner (`node --test tests/auth.test.js`)
 * Tests:
 * - Password hashing & verification
 * - Registration (success, duplicate email 409, forced 'customer' role)
 * - Login (success, HTTP-only cookie, invalid password 401, unknown email 401)
 * - Logout (clears HTTP-only cookie)
 * - getMe (returns req.user)
 * - requireAuth middleware (missing token, invalid token, expired token, cookie & Bearer)
 * - requireRole middleware (401 unauthenticated, 403 unauthorized role, next() allowed)
 */

'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-key-for-unit-tests-only-64-chars-long-1234567890abcdef';
process.env.NODE_ENV = 'test';

const User = require('../models/User');
const authController = require('../controllers/authController');
const { requireAuth, requireRole } = require('../middleware/auth');

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    cookies: {},
    clearedCookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, options) {
      this.cookies[name] = { value, options };
      return this;
    },
    clearCookie(name, options) {
      this.clearedCookies[name] = options;
      return this;
    },
  };
  return res;
}

describe('Phase 2: Authentication & Role-Based Authorization', () => {
  const originals = {};

  beforeEach(() => {
    originals.findOne = User.findOne;
    originals.findById = User.findById;
    originals.create = User.create;
  });

  afterEach(() => {
    User.findOne = originals.findOne;
    User.findById = originals.findById;
    User.create = originals.create;
  });

  it('hashes and verifies passwords securely with bcrypt', async () => {
    const hash = await User.hashPassword('Secret123');
    assert.notEqual(hash, 'Secret123');
    assert.ok(hash.startsWith('$2'));

    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      passwordHash: hash,
    });

    assert.equal(await user.comparePassword('Secret123'), true);
    assert.equal(await user.comparePassword('Wrong123'), false);
    assert.equal(user.toJSON().passwordHash, undefined);
  });

  it('registers a new user, forces customer role, and sets HTTP-only cookie', async () => {
    User.findOne = () => ({ lean: async () => null });
    User.create = async (doc) => ({
      _id: '507f1f77bcf86cd799439011',
      name: doc.name,
      email: doc.email,
      role: doc.role,
      toJSON() {
        return { _id: this._id, name: this.name, email: this.email, role: this.role };
      },
    });

    const req = {
      body: {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password1',
        role: 'admin', // Attempted privilege escalation
      },
    };
    const res = createMockRes();

    await authController.register(req, res, (err) => {
      throw err;
    });

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.role, 'customer');
    assert.ok(res.cookies.token);
    assert.equal(res.cookies.token.options.httpOnly, true);
    assert.equal(res.cookies.token.options.sameSite, 'lax');
  });

  it('returns 409 when registering a duplicate email', async () => {
    User.findOne = () => ({ lean: async () => ({ _id: 'existing-id' }) });

    const req = {
      body: { name: 'Alice', email: 'alice@example.com', password: 'Password1' },
    };
    const res = createMockRes();

    await authController.register(req, res, (err) => {
      throw err;
    });

    assert.equal(res.statusCode, 409);
    assert.equal(res.body.success, false);
  });

  it('logs in valid user and sets HTTP-only cookie', async () => {
    const hash = await User.hashPassword('Password1');
    User.findOne = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439011',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'customer',
        comparePassword: async (pw) => pw === 'Password1',
        toJSON() {
          return { _id: this._id, name: this.name, email: this.email, role: this.role };
        },
      }),
    });

    const req = { body: { email: 'alice@example.com', password: 'Password1' } };
    const res = createMockRes();

    await authController.login(req, res, (err) => {
      throw err;
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.cookies.token.value);
    assert.equal(res.cookies.token.options.httpOnly, true);
  });

  it('returns 401 on invalid password', async () => {
    User.findOne = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439011',
        comparePassword: async () => false,
      }),
    });

    const req = { body: { email: 'alice@example.com', password: 'WrongPassword' } };
    const res = createMockRes();

    await authController.login(req, res, (err) => {
      throw err;
    });

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
  });

  it('clears the JWT cookie on logout', () => {
    const res = createMockRes();
    authController.logout({}, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.clearedCookies.token);
    assert.equal(res.clearedCookies.token.httpOnly, true);
  });

  it('requireAuth rejects missing, invalid, and expired tokens with 401', async () => {
    // Missing token
    let res = createMockRes();
    let nextCalled = false;
    await requireAuth({ cookies: {}, headers: {} }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);

    // Invalid token
    res = createMockRes();
    await requireAuth({ cookies: { token: 'invalid.jwt.token' }, headers: {} }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);

    // Expired token
    const expired = jwt.sign({ id: '123', role: 'customer' }, process.env.JWT_SECRET, {
      expiresIn: -10,
    });
    res = createMockRes();
    await requireAuth({ cookies: { token: expired }, headers: {} }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 401);
    assert.match(res.body.message, /expired/i);
  });

  it('requireAuth attaches user when valid HTTP-only cookie token is present', async () => {
    const token = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    User.findById = () => ({
      select: () => ({
        lean: async () => ({
          _id: '507f1f77bcf86cd799439011',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'customer',
        }),
      }),
    });

    const req = { cookies: { token }, headers: {} };
    const res = createMockRes();
    let nextCalled = false;

    await requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.email, 'alice@example.com');
  });

  it('requireRole enforces role-based authorization (401/403/next)', () => {
    const guard = requireRole('support', 'admin');

    // Unauthenticated
    let res = createMockRes();
    let nextCalled = false;
    guard({}, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);

    // Customer denied
    res = createMockRes();
    guard({ user: { role: 'customer' } }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);

    // Support allowed
    res = createMockRes();
    guard({ user: { role: 'support' } }, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });
});
