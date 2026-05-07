const { Pool } = require('pg');

// Connection via DATABASE_URL (e.g., postgres://user:pass@host:5432/db)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};
