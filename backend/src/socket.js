const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('./logger');

// Attach socket.io handlers to an existing io instance
function attachWebSocket(io) {
  // Authenticate via handshake and attach user payload to socket
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = payload;
      return next();
    } catch (err) {
      return next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    if (user?.role === 'admin') {
      socket.join('admin');
    } else if (user?.role === 'client') {
      socket.join('clients');
    }
    socket.emit('connected', { userId: user?.userId, role: user?.role });
    // simple heartbeat channel
    socket.on('heartbeat', () => {
      socket.emit('heartbeat', { ts: Date.now(), ok: true });
    });
    socket.on('disconnect', (reason) => {
      // Optional: log disconnect
      logger.info({ event: 'socket-disconnect', user, reason });
    });
  });
}

module.exports = { attachWebSocket };
