-- Dharatatva v46 Customer Auth, Saved Addresses & Reverse WhatsApp 24-Hr Window Schema
-- Safe to run on existing Cloudflare D1 database (CREATE TABLE IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS customer_accounts (
  id TEXT PRIMARY KEY,
  phone TEXT UNIQUE,
  email TEXT UNIQUE,
  name TEXT DEFAULT '',
  dob TEXT DEFAULT '',
  google_sub TEXT UNIQUE,
  avatar_url TEXT DEFAULT '',
  wa_window_until TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_otps (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  channel TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  poll_token TEXT UNIQUE,
  attempts INTEGER DEFAULT 0,
  verified_at TEXT DEFAULT '',
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_otps_lookup
  ON customer_otps (identifier, channel, created_at DESC);

CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_account
  ON customer_sessions (account_id);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  phone TEXT DEFAULT '',
  label TEXT DEFAULT 'Home',
  recipient_name TEXT DEFAULT '',
  address_line TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT DEFAULT '',
  pincode TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_account
  ON customer_addresses (account_id, is_default DESC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_phone
  ON customer_addresses (phone);
