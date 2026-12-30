const express = require('express');
const bcrypt = require('bcryptjs');
const { queryOne, run } = require('../db/client');
const {
  signToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
} = require('../middleware/auth');
const { isValidEmail, isValidPhone } = require('../middleware/validate');

const router = express.Router();

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    created_at: row.created_at,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Phone number must be exactly 10 digits.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await run(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'customer')`,
      [name, email, phone, passwordHash]
    );

    const user = await queryOne(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [result.lastInsertRowid]
    );

    const token = signToken(user);
    setAuthCookie(res, token);

    res.status(201).json({ message: 'Registration successful.', token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to register right now.' });
  }
});

// POST /api/auth/login (customer or any valid user)
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const userRow = await queryOne('SELECT * FROM users WHERE email = ?', [email]);
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user);
    setAuthCookie(res, token);

    res.json({ message: 'Login successful.', token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to log in right now.' });
  }
});

// POST /api/auth/admin-login (separate admin-only login)
router.post('/admin-login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const userRow = await queryOne(
      "SELECT * FROM users WHERE email = ? AND role = 'admin'",
      [email]
    );
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user);
    setAuthCookie(res, token);

    res.json({ message: 'Admin login successful.', token, user });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Unable to log in right now.' });
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
