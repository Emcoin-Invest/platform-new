const express = require('express');
const db = require('../db');
const jwt = require('jsonwebtoken');
const logger = require('../logger');
const PDFDocument = require('pdfkit');
const router = express.Router();
const QRCode = require('qrcode');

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

// Generate a PDF for a specific statement
router.get('/statements/:id/pdf', authenticateJWT, async (req, res) => {
  try {
    if (req.user?.role !== 'client') return res.status(403).json({ error: 'Forbidden' });
    const userId = req.user.userId;
    const clientRes = await db.query('SELECT id FROM clients WHERE user_id = $1', [userId]);
    const client_id = clientRes.rows[0]?.id;
    if (!client_id) return res.status(404).json({ error: 'Client not found' });

    const statementId = req.params.id;
    const r = await db.query('SELECT id, title, statement_date, file_url, client_id FROM statements WHERE id = $1', [statementId]);
    const statement = r.rows[0];
    if (!statement) return res.status(404).json({ error: 'Statement not found' });
    if (statement.client_id !== client_id) return res.status(403).json({ error: 'Forbidden' });

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=statement-${statement.id}.pdf`);
    doc.pipe(res);

    doc.fontSize(20).text('Statement', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Title: ${statement.title}`);
    doc.text(`Date: ${statement.statement_date}`);
    doc.text(`Statement ID: ${statement.id}`);
    doc.moveDown();
    doc.text('This is a generated PDF representation of your statement.');
    doc.end();
});

module.exports = router;
