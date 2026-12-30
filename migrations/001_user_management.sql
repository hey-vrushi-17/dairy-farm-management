-- Migration: 001_user_management
-- Adds user management fields, farm membership, and soft-deactivation support.

CREATE TABLE IF NOT EXISTS farms (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  farm_id UUID NOT NULL REFERENCES farms(id),
  full_name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'staff')),
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_farm_active ON users(farm_id, is_active);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
