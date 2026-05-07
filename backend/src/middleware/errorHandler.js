function errorHandler(err, req, res, next) {
  // Basic error shape: { status, message }
  const status = err?.status || 500;
  const message = err?.message || 'Internal Server Error';
  const payload = { error: message };
  res.status(status).json(payload);
}

module.exports = errorHandler;
