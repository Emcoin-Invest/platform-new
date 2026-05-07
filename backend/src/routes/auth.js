const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { z } = require('zod');
const db = require('../db');
const router = express.Router();

// Validation schemas
const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().optional(),
  role: z.string().optional()
});
const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});
const RefreshSchema = z.object({
  refreshToken: z.string().min(1)
});

async function getUserByEmail(email) {
  const res = await db.query('SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1', [email]);
  return res.rows[0];
}

router.post('/register', async (req, res) => {
  // Validate input
  try {
    RegisterSchema.parse(req.body);
  } catch (err) {
    return res.status(400).json({ error: err.errors?.[0]?.message || 'Invalid input' });
  }
  const { email, password, full_name, role = 'client' } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  try {
    const r = await db.query('INSERT INTO users (email, password_hash, full_name, role, language, theme, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING id, email, full_name, role', [email, hashed, full_name || '', role, 'English', 'Light']);
    const user = r.rows[0];
    const accessToken = jwt.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await db.query('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)', [user.id, refreshToken, expiresAt]);
    res.json({ accessToken, refreshToken, user });
  } catch (e) {
    res.status(500).json({ error: 'Register failed', details: e.message });
  }
});

router.post('/login', async (req, res) => {
  // Validate input
  try {
    LoginSchema.parse(req.body);
  } catch (err) {
    return res.status(400).json({ error: err.errors?.[0]?.message || 'Invalid input' });
  }
  const { email, password } = req.body;
  const user = await getUserByEmail(email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return res.status(401).json({ error: 'Invalid credentials' });
  const accessToken = jwt.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await db.query('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)', [user.id, refreshToken, expiresAt]);
  res.json({ accessToken, refreshToken, user });
});

// Refresh access token using refresh token (rotate tokens)
router.post('/refresh', async (req, res) => {
  try {
    RefreshSchema.parse(req.body);
  } catch (err) {
    return res.status(400).json({ error: err.errors?.[0]?.message || 'Invalid input' });
  }
  const { refreshToken } = req.body;
  const rtRes = await db.query('SELECT id, user_id, expires_at, revoked FROM refresh_tokens WHERE token = $1', [refreshToken]);
  const rt = rtRes.rows[0];
  if (!rt || rt.revoked) return res.status(401).json({ error: 'Invalid refresh token' });
  if (rt.expires_at < new Date()) {
    // mark revoked and deny
    await db.query('UPDATE refresh_tokens SET revoked = TRUE WHERE id = $1', [rt.id]);
    return res.status(401).json({ error: 'Refresh token expired' });
  }
  // fetch user
  const userRes = await db.query('SELECT id, email, full_name, role FROM users WHERE id = $1', [rt.user_id]);
  const user = userRes.rows[0];
  if (!user) return res.status(401).json({ error: 'User not found' });
  // rotate tokens
  const newAccess = jwt.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const newRefresh = crypto.randomBytes(40).toString('hex');
  const newExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  // insert new refresh and revoke old
  await db.query('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)', [user.id, newRefresh, newExpires]);
  await db.query('UPDATE refresh_tokens SET revoked = TRUE WHERE id = $1', [rt.id]);
  res.json({ accessToken: newAccess, refreshToken: newRefresh, user });
});

module.exports = router;
