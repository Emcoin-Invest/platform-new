require('dotenv').config();
const express = require('express');
const logger = require('./logger');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;
const http = require('http');
const { Server } = require('socket.io');
const { attachWebSocket } = require('./socket');
const pdfRoutes = require('./routes/statementsPdf');
const twoFARoutes = require('./routes/twoFA');

// Security middleware
app.use(helmet());
// Request logging
app.use((req, res, next) => {
  logger.info({ method: req.method, path: req.originalUrl, ip: req.ip });
  next();
});

// CORS: allow origins from environment variable
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean);
const corsOptions = {
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  }
};
app.use(cors(corsOptions));

// Body parsing
app.use(express.json());
// Setup HTTP server and WebSocket (Socket.IO)
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: allowedOrigins } });
attachWebSocket(io);
// Attach PDF routes
app.use('/api', pdfRoutes);
// Attach 2FA routes
app.use('/api', twoFARoutes);

// Rate limiting
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, message: 'Too many authentication requests, please try again later.' });
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 500, message: 'Too many requests from this IP, please try again later.' });

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Apply rate limits per route category
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api', apiLimiter, apiRoutes);

app.use(errorHandler);
httpServer.listen(PORT, () => {
  console.log(`Investment backend listening on port ${PORT}`);
});
