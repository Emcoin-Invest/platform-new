/* Simple development seed script. Use with care in prod - intended for dev DB only. */
require('dotenv').config();
const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false });
  await client.connect();
  const hash = await bcrypt.hash('DevPass123', 10);
  // Minimal seed: insert a demo user and a demo product
  try {
    // users
    await client.query("INSERT INTO users (email, password_hash, full_name, role, language, theme, created_at) VALUES ($1,$2,$3,$4,$5,$6,NOW()) ON CONFLICT (email) DO NOTHING", ['admin@demo.local', hash, 'Demo Admin', 'admin', 'English', 'Light']);
    // clients
    await client.query("INSERT INTO clients (user_id, client_code, risk_profile, onboarding_status) VALUES ((SELECT id FROM users WHERE email=$1), 'DEMO-001', 'Moderate', 'Active') ON CONFLICT (client_code) DO NOTHING", ['admin@demo.local']);
  } catch (e) {
    console.error('Seed error:', e);
  } finally {
    await client.end();
  }
}

main().then(() => console.log('Seed completed')).catch(err => console.error('Seed failed', err));
