# Dharatatva — Cloudflare Pages + Workers + D1 + R2 Setup Guide

## Contents of This ZIP
- `wrangler.toml` — Cloudflare Pages + D1 + R2 binding config
- `schema.sql` — 8-table SQLite/D1 schema (categories, products, variants, customers, orders, order_items, coupons, settings)
- `seed.sql` — Pre-loaded with all 4 categories, 30 Dharatatva products, 19 size variants, and 2 default coupons
- `admin/` — Responsive Mobile + Desktop Admin Panel (`/admin`)
- `functions/` — Cloudflare Pages Functions (Workers APIs for Catalog, Checkout/Orders, Razorpay Webhook, R2 Media Streaming, and Protected Admin APIs)

## Quick Deployment Steps (Zero Monthly Cost)
1. **GitHub Repo mein merge karein:** Is ZIP ke andar ki sabhi files/folders (`wrangler.toml`, `schema.sql`, `seed.sql`, `admin/`, `functions/`) apne existing Dharatatva repo ke root mein upload/commit karein.
2. **Cloudflare Pages connect karein:**
   - `dash.cloudflare.com` -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
   - Apna GitHub repo select karein -> Framework preset: **None**, Build command: *(khali)*, Output directory: `.` (ya khali) -> **Save and Deploy**.
3. **D1 Database banayein:**
   - Cloudflare Dashboard -> **Storage & Databases** -> **D1 SQL Database** -> **Create** -> Name: `dharatatva-db`.
   - `dharatatva-db` -> **Console** tab -> pehle `schema.sql` paste karke **Execute** karein, phir `seed.sql` paste karke **Execute** karein.
4. **R2 Media Bucket banayein:**
   - **R2 Object Storage** -> **Create bucket** -> Name: `dharatatva-media` (Location: Asia-Pacific).
5. **Bindings & Secrets add karein:**
   - Apne Cloudflare Pages project -> **Settings** -> **Bindings**:
     - Add **D1 database**: Variable name = `DB`, Database = `dharatatva-db`
     - Add **R2 bucket**: Variable name = `MEDIA_BUCKET`, Bucket = `dharatatva-media`
   - **Settings** -> **Variables and Secrets** -> Add **Encrypted Secrets**:
     - `ADMIN_PASSWORD` = Apna strong password
     - `SESSION_SECRET` = Koi bhi 32+ character random string
     - *(Optional Razorpay)* `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
     - *(Optional Google Sheet auto-backup)* `GOOGLE_SHEET_WEBHOOK_URL`
6. **Redeploy & Verify:**
   - **Deployments** -> Latest deployment -> **Retry deployment**.
   - Open `https://<your-site>.pages.dev/api/catalog` (30 products JSON dikhna chahiye).
   - Open `https://<your-site>.pages.dev/admin/` aur apne `ADMIN_PASSWORD` se sign in karein!
