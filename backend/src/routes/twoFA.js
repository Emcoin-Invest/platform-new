const express = require('express');
const db = require('../db');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const router = express.Router();

function authenticateJWT(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.sendStatus(401);
  const token = header.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    res.sendStatus(403);
  }
}

// Setup 2FA for the current user
router.post('/setup-2fa', authenticateJWT, async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.userId;
  const secret = speakeasy.generateSecret({ length: 20, name: 'Investment Portal' });
  try {
    await db.query('UPDATE users SET two_factor_secret = $1 WHERE id = $2', [secret.base32, userId]);
  } catch (e) {
    return res.status(500).json({ error: 'Failed to save 2FA secret', details: e?.message });
  }
  try {
    const qrDataURL = await QRCode.toDataURL(secret.otpauth_url);
    res.json({ secret: secret.base32, otpauth_url: secret.otpauth_url, qrDataURL });
  } catch {
    res.json({ secret: secret.base32, otpauth_url: secret.otpauth_url });
  }
});

// Verify 2FA token and enable it for the user
router.post('/verify-2fa', authenticateJWT, async (req, res) => {
  const { token } = req.body;
  const userId = req.user.userId;
  const userRes = await db.query('SELECT two_factor_secret FROM users WHERE id = $1', [userId]);
  const secret = userRes.rows[0]?.two_factor_secret;
  if (!secret) return res.status(400).json({ error: '2FA not configured' });
  const verified = speakeasy.totp.verify({ secret, encoding: 'base32', token });
  if (verified) {
    await db.query('UPDATE users SET two_factor_enabled = TRUE WHERE id = $1', [userId]);
    res.json({ success: true });
  } else {
    res.status(400).json({ error: 'Invalid token' });
  }
});

// Disable 2FA for the user
router.post('/disable-2fa', authenticateJWT, async (req, res) => {
  const userId = req.user.userId;
  try {
    await db.query('UPDATE users SET two_factor_enabled = FALSE, two_factor_secret = NULL WHERE id = $1', [userId]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to disable 2FA', details: e?.message });
  }
});

module.exports = router;
