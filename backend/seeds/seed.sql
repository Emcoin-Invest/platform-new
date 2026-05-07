-- Seed script for backend (adjust to your schema)
-- Users
INSERT INTO users (id, email, password_hash, role, full_name) VALUES
 ('u1', 'admin@demo.com', '$2b$12$examplehash', 'admin', 'Admin User'),
 ('u2', 'client1@demo.com', '$2b$12$examplehash', 'client', 'Client One');
-- 2FA fields
ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_secret text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_enabled boolean DEFAULT false;

-- Clients
INSERT INTO clients (id, user_id, client_code, risk_profile, onboarding_status, nationality, dob, address) VALUES
 ('c1', 'u2', 'AE-2401', 'Moderate', 'Active', 'Emirati', '1985-03-12', 'Villa 22, Al Bateen, Abu Dhabi');

-- Products
INSERT INTO products (id, name, type, currency, description, status, min_subscription, nav) VALUES
 ('p1', 'Emirates Growth Fund', 'Fund', 'AED', 'Diversified GCC equity fund.', 'Active', 10000, 142.5);

-- Portfolios/Holdings
INSERT INTO portfolios (id, client_id) VALUES ('port1', 'c1');
INSERT INTO holdings (id, portfolio_id, product_id, quantity, average_cost, currency, price, marketValue) VALUES
 ('h1', 'port1', 'p1', 50, 130, 'AED', 140, 7000);

-- Dividends/Statements/Requests
INSERT INTO dividends (id, portfolio_id, product_id, client_id, amount, date, status) VALUES ('d1', 'port1', 'p1', 'c1', 1000, '2025-03-31', 'Distributed');
INSERT INTO statements (id, client_id, title, statement_date) VALUES ('s1', 'c1', 'Q1 2025', '2025-03-31');
INSERT INTO requests (id, client_id, request_type, product_id, amount, message, status) VALUES ('r1', 'c1', 'General Inquiry', NULL, NULL, 'Test request', 'Submitted');
-- Additional seeds for UI tests
INSERT INTO requests (id, client_id, request_type, product_id, amount, message, status) VALUES ('r6', 'c1', 'Document Request', NULL, NULL, 'Factsheet please', 'Under Review');
