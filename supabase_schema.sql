-- Supabase PostgreSQL Database Schema for 3PL Space Management

-- 1. Users Table (Access Control)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(255) DEFAULT 'thirujanakan@gmail.com',
  reset_token VARCHAR(6) DEFAULT NULL,
  reset_token_expires TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Providers Table (3PL Companies)
CREATE TABLE IF NOT EXISTS providers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  contract_pallets INT NOT NULL DEFAULT 0,
  contract_cbm DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Movements Table (Inbound / Outbound records)
CREATE TABLE IF NOT EXISTS movements (
  id SERIAL PRIMARY KEY,
  provider_id INT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('in', 'out')),
  date DATE NOT NULL,
  batch VARCHAR(50) DEFAULT NULL,
  pallets INT NOT NULL DEFAULT 0,
  boxes INT NOT NULL DEFAULT 0,
  cbm DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  note TEXT DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for performance
CREATE INDEX IF NOT EXISTS idx_movement_date ON movements (date);
CREATE INDEX IF NOT EXISTS idx_movement_provider ON movements (provider_id);

-- 4. Settings Table
CREATE TABLE IF NOT EXISTS settings (
  id INT PRIMARY KEY DEFAULT 1,
  fy_start_month INT NOT NULL DEFAULT 4 CHECK (fy_start_month BETWEEN 1 AND 12),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed default settings if empty
INSERT INTO settings (id, fy_start_month) 
VALUES (1, 4) 
ON CONFLICT (id) DO NOTHING;
