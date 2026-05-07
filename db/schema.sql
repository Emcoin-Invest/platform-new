-- PostgreSQL schema for Investment Portal (production-ready foundation)
-- Prerequisites: enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users (application accounts)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'client',
  language TEXT DEFAULT 'English',
  theme TEXT DEFAULT 'Light',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clients linked to users
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  client_code TEXT UNIQUE,
  risk_profile TEXT,
  onboarding_status TEXT,
  nationality TEXT,
  dob DATE,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Portfolios owned by users
CREATE TABLE portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Investment products / instruments
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT,
  currency TEXT,
  description TEXT,
  status TEXT,
  isin TEXT,
  inception_date DATE,
  nav DECIMAL(18,6),
  min_subscription DECIMAL(18,2),
  management_fee DECIMAL(5,4),
  dividend_yield DECIMAL(5,4),
  dividend_frequency TEXT,
  last_dividend DECIMAL(18,6),
  last_dividend_date DATE,
  benchmark TEXT
);

-- Holdings: position of a product within a portfolio
CREATE TABLE holdings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID REFERENCES portfolios(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  quantity DECIMAL(20,6),
  average_cost DECIMAL(20,6),
  currency TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Historical prices for products
CREATE TABLE prices (
  instrument_id UUID REFERENCES products(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  price DECIMAL(20,6),
  PRIMARY KEY (instrument_id, date)
);

-- Statements (PDFs / documents)
CREATE TABLE statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  title TEXT,
  statement_date DATE,
  file_url TEXT
);

-- Service/Support requests
CREATE TABLE requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  request_type TEXT,
  product_id UUID,
  amount DECIMAL,
  message TEXT,
  status TEXT,
  admin_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Dividends paid to clients
CREATE TABLE dividends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  amount DECIMAL,
  date DATE,
  status TEXT
);

-- Transactions (audit trail of portfolio activity)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID REFERENCES portfolios(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  type TEXT,
  quantity DECIMAL,
  price DECIMAL,
  date TIMESTAMPTZ DEFAULT NOW()
);

-- Simple audit logs to track admin actions
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor TEXT,
  action TEXT,
  entity TEXT,
  label TEXT,
  ts TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster lookups
CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_clients_user_id ON clients (user_id);
CREATE INDEX idx_holdings_portfolio ON holdings (portfolio_id);
CREATE INDEX idx_transactions_portfolio ON transactions (portfolio_id);

-- Refresh tokens for extended login sessions
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  revoked BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_refresh_user ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_revoked ON refresh_tokens (revoked);
