const express = require('express');
const db = require('../db');
const jwt = require('jsonwebtoken');
const logger = require('../logger');
const { z } = require('zod');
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

// Portfolio: client's portfolios with holdings and computed totals
router.get('/portfolios/me', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'client') return res.status(403).json({ error: 'Forbidden' });
    const userId = req.user.userId;
    // Get client id for this user
    const clientRes = await db.query('SELECT id FROM clients WHERE user_id = $1', [userId]);
    const clientIds = clientRes.rows.map(r => r.id);
    if (!clientIds.length) return res.json({ portfolios: [] });

    // Get portfolios for this user
    const portRes = await db.query('SELECT id, name FROM portfolios WHERE user_id = $1', [userId]);
    const portfolios = portRes.rows.map(p => ({ id: p.id, name: p.name }));
    // Fetch holdings for all portfolios
    const ph = await db.query(`SELECT pf.id AS portfolio_id, h.id AS holding_id, h.product_id, h.quantity, h.average_cost, h.currency, p.name AS product_name, p.type AS product_type
      FROM holdings h
      JOIN portfolios pf ON h.portfolio_id = pf.id
      JOIN products p ON h.product_id = p.id
      WHERE pf.user_id = $1`, [userId]);
    const holdingsByPortfolio = {};
    const productIds = new Set();
    ph.rows.forEach(r => {
      const pid = r.product_id;
      productIds.add(pid);
      if (!holdingsByPortfolio[r.portfolio_id]) holdingsByPortfolio[r.portfolio_id] = [];
      holdingsByPortfolio[r.portfolio_id].push({
        id: r.holding_id,
        product_id: pid,
        quantity: r.quantity,
        average_cost: r.average_cost,
        currency: r.currency,
        product_name: r.product_name,
        product_type: r.product_type
      });
    });
    // Fetch latest prices for all products in holdings
    let priceMap = {};
    if (productIds.size > 0) {
      const idsArray = Array.from(productIds);
      const priceRes = await db.query('SELECT instrument_id, price FROM prices WHERE instrument_id = ANY($1)', [idsArray]);
      priceRes.rows.forEach(r => { priceMap[r.instrument_id] = r.price; });
    }
    // Assemble result with calculations per portfolio
    const result = portfolios.map(p => {
      const holds = holdingsByPortfolio[p.id] || [];
      const portfolioMV = holds.reduce((s, h) => s + (h.quantity * (priceMap[h.product_id] ?? 0)), 0);
      const portfolioCost = holds.reduce((s, h) => s + (h.quantity * h.average_cost), 0);
      const holdingsOut = holds.map(h => {
        const mv = h.quantity * (priceMap[h.product_id] ?? 0);
        const gl = mv - (h.quantity * h.average_cost);
        const allocPct = portfolioMV > 0 ? (mv / portfolioMV) * 100 : 0;
        return {
          id: h.id,
          product_id: h.product_id,
          product_name: h.product_name,
          product_type: h.product_type,
          quantity: h.quantity,
          average_cost: h.average_cost,
          currency: h.currency,
          price: priceMap[h.product_id] ?? 0,
          marketValue: mv,
          unrealizedGL: gl,
          allocPct: allocPct.toFixed(2)
        };
      });
      return {
        id: p.id,
        name: p.name,
        totalMV: portfolioMV,
        totalCost: portfolioCost,
        totalGL: portfolioMV - portfolioCost,
        holdings: holdingsOut
      };
    });
    res.json({ portfolios: result });
  } catch (e) {
    logger.error({ error: 'Failed to fetch portfolios', details: e?.message });
    res.status(500).json({ error: 'Failed to fetch portfolios', details: e?.message });
  }
});

// Requests (client)
const RequestSchema = z.object({
  type: z.string(),
  product_id: z.string().optional().nullable(),
  amount: z.number().optional(),
  message: z.string()
});
router.post('/requests', authenticateJWT, async (req, res) => {
  try { RequestSchema.parse(req.body); } catch (err) { return res.status(400).json({ error: err.errors?.[0]?.message || 'Invalid input' }); }
  if (req.user?.role !== 'client') return res.status(403).json({ error: 'Forbidden' });
  const userId = req.user.userId;
  // get client_id for this user
  const clientRes = await db.query('SELECT id FROM clients WHERE user_id = $1', [userId]);
  if (clientRes.rows.length === 0) return res.status(404).json({ error: 'Client not found' });
  const client_id = clientRes.rows[0].id;
  const { type, product_id, amount, message } = req.body;
  const r = await db.query(
    'INSERT INTO requests (client_id, request_type, product_id, amount, message, status, admin_note, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW()) RETURNING *', 
    [client_id, type, product_id || null, amount || null, message, 'Submitted', '']
  );
  logger.info({ action: 'Client submitted request', request_id: r.rows[0].id, client_id });
  res.json(r.rows[0]);
});
router.get('/requests/me', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'client') return res.status(403).json({ error: 'Forbidden' });
    const userId = req.user.userId;
    const clientRes = await db.query('SELECT id FROM clients WHERE user_id = $1', [userId]);
    const client_id = clientRes.rows[0]?.id;
    if (!client_id) return res.status(404).json({ error: 'Client not found' });
    const r = await db.query(
      `SELECT r.id, r.request_type, r.product_id, r.amount, r.message, r.status, r.admin_note, r.created_at, r.updated_at, p.name AS product_name
       FROM requests r LEFT JOIN products p ON r.product_id = p.id
       WHERE r.client_id = $1
       ORDER BY r.created_at DESC`, [client_id]
    );
    res.json(r.rows);
  } catch (e) {
    logger.error({ error: 'Failed to fetch client requests', details: e?.message });
    res.status(500).json({ error: 'Failed to fetch client requests', details: e?.message });
  }
});

// Statements (client)
router.get('/statements/me', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'client') return res.status(403).json({ error: 'Forbidden' });
    const userId = req.user.userId;
    const clientRes = await db.query('SELECT id FROM clients WHERE user_id = $1', [userId]);
    const client_id = clientRes.rows[0]?.id;
    if (!client_id) return res.status(404).json({ error: 'Client not found' });
    const r = await db.query('SELECT id, title, statement_date, file_url FROM statements WHERE client_id = $1 ORDER BY statement_date DESC', [client_id]);
    res.json(r.rows);
  } catch (e) {
    logger.error({ error: 'Failed to fetch statements', details: e?.message });
    res.status(500).json({ error: 'Failed to fetch statements', details: e?.message });
  }
});

// Dividends (client)
router.get('/dividends/me', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'client') return res.status(403).json({ error: 'Forbidden' });
    const userId = req.user.userId;
    const clientRes = await db.query('SELECT id FROM clients WHERE user_id = $1', [userId]);
    const client_id = clientRes.rows[0]?.id;
    if (!client_id) return res.status(404).json({ error: 'Client not found' });
    const r = await db.query('SELECT d.id, d.product_id, d.amount, d.date, d.status, p.name AS product_name, p.currency FROM dividends d LEFT JOIN products p ON d.product_id = p.id WHERE d.client_id = $1 ORDER BY d.date DESC', [client_id]);
    res.json(r.rows);
  } catch (e) {
    logger.error({ error: 'Failed to fetch dividends', details: e?.message });
    res.status(500).json({ error: 'Failed to fetch dividends', details: e?.message });
  }
});

// Admin endpoints
router.get('/admin/clients', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const q = `SELECT cl.id AS client_id, cl.client_code, us.full_name AS client_owner, SUM(h.quantity * pr.nav) AS total_mv, SUM(h.quantity * h.average_cost) AS total_cost
      FROM clients cl
      JOIN portfolios pf ON cl.user_id = pf.user_id
      JOIN holdings h ON h.portfolio_id = pf.id
      JOIN products pr ON pr.id = h.product_id
      JOIN users us ON cl.user_id = us.id
      GROUP BY cl.id, cl.client_code, us.full_name`;
    const r = await db.query(q);
    res.json(r.rows);
  } catch (e) {
    logger.error({ error: 'Failed to fetch admin clients', details: e?.message });
    res.status(500).json({ error: 'Failed to fetch admin clients', details: e?.message });
  }
});

const RequestUpdateSchema = z.object({
  status: z.string(),
  admin_note: z.string().optional()
});
router.put('/admin/requests/:id', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const id = req.params.id;
    RequestUpdateSchema.parse(req.body);
    const { status, admin_note } = req.body;
    const r = await db.query('UPDATE requests SET status = $1, admin_note = $2, updated_at = NOW() WHERE id = $3 RETURNING *', [status, admin_note || '', id]);
    if (r.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    res.json(r.rows[0]);
  } catch (e) {
    logger.error({ error: 'Failed to update admin request', details: e?.message });
    res.status(500).json({ error: 'Failed to update admin request', details: e?.message });
  }
});

const DividendCreateSchema = z.object({
  client_id: z.string(),
  product_id: z.string().optional(),
  amount: z.number(),
  date: z.string().optional(),
  status: z.string().optional()
});
router.post('/admin/dividends', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    DividendCreateSchema.parse(req.body);
    const { client_id, product_id, amount, date, status } = req.body;
    const d = await db.query('INSERT INTO dividends (product_id, client_id, amount, date, status) VALUES ($1, $2, $3, $4, $5) RETURNING *', [product_id || null, client_id, amount, date || null, status || 'Distributed']);
    res.json(d.rows[0]);
  } catch (e) {
    logger.error({ error: 'Failed to create admin dividend', details: e?.message });
    res.status(500).json({ error: 'Failed to create admin dividend', details: e?.message });
  }
});

module.exports = router;
