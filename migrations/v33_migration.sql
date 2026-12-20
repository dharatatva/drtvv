-- ============================================================================
-- Dharatatva v33 Full-Stack Migration (Cloudflare D1)
-- Safe additive migration: Per-Product Audio/Voice + Custom PDP Details + CMS Pages
-- Run once: wrangler d1 execute dharatatva-db --remote --file=migrations/v33_migration.sql
-- (Note: v33 APIs also self-migrate columns automatically if not yet applied!)
-- ============================================================================

ALTER TABLE products ADD COLUMN audio_url TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN details_json TEXT DEFAULT '{}';

INSERT OR IGNORE INTO settings (key, value) VALUES ('ambient_audio_url', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('sanctum_hours', 'Mon – Sat · 9:30 AM – 6:30 PM');
INSERT OR IGNORE INTO settings (key, value) VALUES ('care_email', 'care@dharatatva.com');
INSERT OR IGNORE INTO settings (key, value) VALUES ('pages_json', '{}');
