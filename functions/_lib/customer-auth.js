import { buildAuthOtpEmail, buildOrderStageEmail, buildWhatsAppOrderStageMessage } from "./email-templates.js";

/**
 * Dharatatva v46 — Shared Customer Auth, OTP, Reverse-WhatsApp & Address Helpers
 * - Zero npm dependencies (Web Crypto API native to Cloudflare Workers/Pages)
 * - Auto-ensures D1 auth tables exist on first call (zero crash before manual migration)
 */

const COOKIE_NAME = "dt_cust_sess";
const SESSION_DAYS = 365;
let schemaReady = false;

export function jsonRes(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function cleanStr(v, maxLen = 160) {
  return String(v === null || v === undefined ? "" : v).trim().slice(0, maxLen);
}

export function cleanPhone(v) {
  const digits = String(v || "").replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  return "";
}

export function cleanEmail(v) {
  const e = String(v || "").trim().toLowerCase().slice(0, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : "";
}

export function maskEmail(email) {
  if (!email || !email.includes("@")) return "";
  const [local, domain] = email.split("@");
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

export function randomHex(byteLen = 24) {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateOtp4() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(1000 + (arr[0] % 9000));
}

export async function sha256Hex(text) {
  const buf = new TextEncoder().encode(String(text));
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function ensureAuthSchema(db) {
  if (schemaReady || !db) return;
  const stmts = [
    `CREATE TABLE IF NOT EXISTS customer_accounts (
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
    )`,
    `CREATE TABLE IF NOT EXISTS customer_otps (
      id TEXT PRIMARY KEY,
      identifier TEXT NOT NULL,
      channel TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      poll_token TEXT UNIQUE,
      attempts INTEGER DEFAULT 0,
      verified_at TEXT DEFAULT '',
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS customer_sessions (
      token_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS customer_addresses (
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
    )`,
    `CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      order_id TEXT DEFAULT '',
      account_id TEXT NOT NULL,
      author TEXT NOT NULL,
      city TEXT DEFAULT 'India',
      rating INTEGER DEFAULT 5,
      params_json TEXT DEFAULT '{}',
      tags_json TEXT DEFAULT '[]',
      review_text TEXT DEFAULT '',
      images_json TEXT DEFAULT '[]',
      is_verified INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS customer_loyalty_txns (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      points INTEGER NOT NULL,
      reason TEXT NOT NULL,
      coupon_code TEXT DEFAULT '',
      ref_id TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS customer_refill_dismissals (
      account_id TEXT NOT NULL,
      dismiss_key TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (account_id, dismiss_key)
    )`,
  ];
  await db.batch(stmts.map((s) => db.prepare(s)));
  schemaReady = true;
}

export function parseCookieToken(request) {
  const raw = request.headers.get("Cookie") || "";
  const parts = raw.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    if (k === COOKIE_NAME) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return "";
}

export function buildSessionCookie(token, maxAgeSec = SESSION_DAYS * 86400) {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function getSettingVal(db, key, fallback = "") {
  try {
    const row = await db.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first();
    return row && row.value ? String(row.value) : fallback;
  } catch {
    return fallback;
  }
}

export async function upsertCustomerAccount(db, info = {}) {
  const phone = cleanPhone(info.phone);
  const email = cleanEmail(info.email);
  const googleSub = cleanStr(info.google_sub, 120);
  const name = cleanStr(info.name, 80);
  const avatarUrl = cleanStr(info.avatar_url, 320);
  const waWindowUntil = cleanStr(info.wa_window_until, 40);

  let acc = null;
  if (googleSub) {
    acc = await db.prepare("SELECT * FROM customer_accounts WHERE google_sub = ?").bind(googleSub).first();
  }
  if (!acc && phone) {
    acc = await db.prepare("SELECT * FROM customer_accounts WHERE phone = ?").bind(phone).first();
  }
  if (!acc && email) {
    acc = await db.prepare("SELECT * FROM customer_accounts WHERE email = ?").bind(email).first();
  }

  // Pull best existing name from legacy orders/customers table if name is blank
  let fallbackName = name;
  if (!fallbackName && phone) {
    try {
      const prev = await db
        .prepare("SELECT customer_name FROM orders WHERE customer_phone LIKE ? ORDER BY created_at DESC LIMIT 1")
        .bind(`%${phone}`)
        .first();
      if (prev && prev.customer_name) fallbackName = cleanStr(prev.customer_name, 80);
    } catch {}
  }

  if (!acc) {
    const id = "ca_" + randomHex(10);
    await db
      .prepare(
        `INSERT INTO customer_accounts (id, phone, email, name, google_sub, avatar_url, wa_window_until, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
      )
      .bind(id, phone || null, email || null, fallbackName || "", googleSub || null, avatarUrl || "", waWindowUntil || "")
      .run();
    acc = await db.prepare("SELECT * FROM customer_accounts WHERE id = ?").bind(id).first();
  } else {
    const nextPhone = acc.phone || phone || null;
    const nextEmail = acc.email || email || null;
    const nextSub = acc.google_sub || googleSub || null;
    const nextName = acc.name || fallbackName || "";
    const nextAvatar = avatarUrl || acc.avatar_url || "";
    const nextWa = waWindowUntil || acc.wa_window_until || "";

    // Guard against unique constraint conflict if phone/email already belongs to another account
    let safePhone = nextPhone;
    if (safePhone && safePhone !== acc.phone) {
      const clash = await db.prepare("SELECT id FROM customer_accounts WHERE phone = ? AND id != ?").bind(safePhone, acc.id).first();
      if (clash) safePhone = acc.phone || null;
    }
    let safeEmail = nextEmail;
    if (safeEmail && safeEmail !== acc.email) {
      const clash = await db.prepare("SELECT id FROM customer_accounts WHERE email = ? AND id != ?").bind(safeEmail, acc.id).first();
      if (clash) safeEmail = acc.email || null;
    }

    await db
      .prepare(
        `UPDATE customer_accounts
         SET phone = ?, email = ?, name = ?, google_sub = ?, avatar_url = ?, wa_window_until = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(safePhone, safeEmail, nextName, nextSub, nextAvatar, nextWa, acc.id)
      .run();
    acc = await db.prepare("SELECT * FROM customer_accounts WHERE id = ?").bind(acc.id).first();
  }

  // Auto-backfill historical shipping addresses from orders table if account has 0 saved addresses!
  if (acc && acc.phone) {
    const existingCnt = await db
      .prepare("SELECT COUNT(*) AS cnt FROM customer_addresses WHERE account_id = ? OR phone = ?")
      .bind(acc.id, acc.phone)
      .first();
    if (!existingCnt || Number(existingCnt.cnt) === 0) {
      try {
        const pastOrds = await db
          .prepare(
            `SELECT customer_name, address_line, city, state, pincode
             FROM orders
             WHERE customer_phone LIKE ? AND address_line IS NOT NULL AND address_line != ''
             ORDER BY created_at DESC LIMIT 6`
          )
          .bind(`%${acc.phone}`)
          .all();
        let isFirst = true;
        for (const po of pastOrds.results || []) {
          await upsertCustomerAddress(db, acc, {
            label: isFirst ? "Home" : "Other",
            recipient_name: po.customer_name || acc.name || "",
            address_line: po.address_line,
            city: po.city || "",
            state: po.state || "",
            pincode: po.pincode || "",
            is_default: isFirst ? 1 : 0,
          });
          isFirst = false;
        }
      } catch {}
    }
  }

  return acc;
}

export async function createCustomerSession(db, account) {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const expIso = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  await db
    .prepare(
      `INSERT INTO customer_sessions (token_hash, account_id, phone, email, expires_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(tokenHash, account.id, account.phone || "", account.email || "", expIso)
    .run();
  return { token, cookie: buildSessionCookie(token) };
}

export async function getAuthenticatedAccount(request, env) {
  if (!env || !env.DB) return null;
  const token = parseCookieToken(request);
  if (!token) return null;
  await ensureAuthSchema(env.DB);
  const tokenHash = await sha256Hex(token);
  const sess = await env.DB.prepare(
    "SELECT * FROM customer_sessions WHERE token_hash = ?"
  ).bind(tokenHash).first();
  if (!sess) return null;
  if (new Date(sess.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare("DELETE FROM customer_sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  const acc = await env.DB.prepare("SELECT * FROM customer_accounts WHERE id = ?").bind(sess.account_id).first();
  return acc || null;
}

export function serializeAccount(acc) {
  if (!acc) return null;
  return {
    id: acc.id,
    name: acc.name || "",
    phone: acc.phone || "",
    email: acc.email || "",
    dob: acc.dob || "",
    avatar_url: acc.avatar_url || "",
    wa_window_active: Boolean(acc.wa_window_until && new Date(acc.wa_window_until).getTime() > Date.now()),
  };
}

export async function getCustomerAddresses(db, account) {
  if (!account) return [];
  const res = account.phone
    ? await db
        .prepare(
          `SELECT * FROM customer_addresses
           WHERE account_id = ? OR (phone != '' AND phone = ?)
           ORDER BY is_default DESC, updated_at DESC`
        )
        .bind(account.id, account.phone)
        .all()
    : await db
        .prepare(
          `SELECT * FROM customer_addresses
           WHERE account_id = ?
           ORDER BY is_default DESC, updated_at DESC`
        )
        .bind(account.id)
        .all();

  return (res.results || []).map((a) => ({
    id: a.id,
    label: a.label || "Home",
    recipient_name: a.recipient_name || account.name || "",
    phone: a.phone || account.phone || "",
    address_line: a.address_line || "",
    city: a.city || "",
    state: a.state || "",
    pincode: a.pincode || "",
    is_default: Boolean(a.is_default),
  }));
}

export async function upsertCustomerAddress(db, account, input) {
  const addressLine = cleanStr(input.address_line, 240);
  const city = cleanStr(input.city, 60);
  const state = cleanStr(input.state, 60);
  const pincode = String(input.pincode || "").replace(/\D/g, "").slice(0, 6);
  const label = ["Home", "Office", "Other"].includes(input.label) ? input.label : "Home";
  const recipientName = cleanStr(input.recipient_name || account.name || "", 80);
  const phone = cleanPhone(input.phone || account.phone || "");
  const wantDefault = Boolean(input.is_default);

  if (!addressLine || !city || pincode.length !== 6) return null;

  // Deduplicate exact same pincode + normalized address line
  const normLine = addressLine.toLowerCase().replace(/\s+/g, " ");
  const existingRows = await db
    .prepare("SELECT * FROM customer_addresses WHERE account_id = ? AND pincode = ?")
    .bind(account.id, pincode)
    .all();

  const dup = (existingRows.results || []).find(
    (r) => String(r.address_line || "").toLowerCase().replace(/\s+/g, " ") === normLine
  );

  if (wantDefault) {
    await db.prepare("UPDATE customer_addresses SET is_default = 0 WHERE account_id = ?").bind(account.id).run();
  }

  if (dup) {
    await db
      .prepare(
        `UPDATE customer_addresses
         SET label = ?, recipient_name = ?, phone = ?, city = ?, state = ?,
             is_default = CASE WHEN ? = 1 THEN 1 ELSE is_default END,
             updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(label, recipientName, phone, city, state, wantDefault ? 1 : 0, dup.id)
      .run();
    return dup.id;
  }

  const countRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM customer_addresses WHERE account_id = ?")
    .bind(account.id)
    .first();
  const makeDefault = wantDefault || !countRow || Number(countRow.cnt) === 0;

  const id = "addr_" + randomHex(8);
  await db
    .prepare(
      `INSERT INTO customer_addresses (id, account_id, phone, label, recipient_name, address_line, city, state, pincode, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(id, account.id, phone, label, recipientName, addressLine, city, state, pincode, makeDefault ? 1 : 0)
    .run();
  return id;
}

export async function sendTransactionalEmail(env, { to, subject, html, text }) {
  const toEmail = cleanEmail(to);
  if (!toEmail) return { provider: "none", sent: false };

  const fromEmail = env.EMAIL_FROM || "care@dharatatva.in";
  const fromName = env.EMAIL_FROM_NAME || "Dharatatva - Elements of Earth";

  // Option 1: Brevo Free Tier (300 emails/day free — env.BREVO_API_KEY)
  if (env.BREVO_API_KEY) {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        to: [{ email: toEmail }],
        subject,
        htmlContent: html,
        textContent: text || undefined,
      }),
    });
    if (!r.ok) {
      const txt = await r.text().catch(() => "");
      throw new Error(`Email service error (${r.status}): ${txt.slice(0, 120)}`);
    }
    return { provider: "brevo", sent: true };
  }

  // Option 2: Resend Free Tier (3,000 emails/month free — env.RESEND_API_KEY)
  if (env.RESEND_API_KEY) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [toEmail],
        subject,
        html,
        text: text || undefined,
      }),
    });
    if (!r.ok) {
      const txt = await r.text().catch(() => "");
      throw new Error(`Email service error (${r.status}): ${txt.slice(0, 120)}`);
    }
    return { provider: "resend", sent: true };
  }

  // Option 3: Free Gmail Google Apps Script Webhook (₹0 · Zero DNS required!)
  if (env.EMAIL_WEBHOOK_URL) {
    const r = await fetch(env.EMAIL_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: env.EMAIL_WEBHOOK_SECRET || "",
        to: toEmail,
        subject,
        html,
        text: text || "",
      }),
    });
    if (!r.ok) {
      throw new Error(`Email bridge error (${r.status})`);
    }
    return { provider: "gmail_bridge", sent: true };
  }

  return { provider: "none", sent: false };
}

export async function sendEmailOtp(env, toEmail, otpCode, recipientName = "", siteUrl = "") {
  const tpl = buildAuthOtpEmail({
    otpCode,
    recipientName,
    siteUrl: siteUrl || env.SITE_URL || "https://drtvv.pages.dev",
  });
  return sendTransactionalEmail(env, {
    to: toEmail,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  });
}

export async function sendWhatsAppReply(env, toPhoneWithCc, textBody) {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    console.error("[WA-REPLY] Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID");
    return false;
  }
  const cleanTo = String(toPhoneWithCc || "").replace(/\D/g, "");
  if (cleanTo.length < 10) return false;
  const fullTo = cleanTo.length === 10 ? "91" + cleanTo : cleanTo;

  const r = await fetch(
    `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: fullTo,
        type: "text",
        text: { body: textBody },
      }),
    }
  );
  if (!r.ok) {
    const errTxt = await r.text().catch(() => "");
    console.error("[WA-REPLY-ERR]", r.status, errTxt.slice(0, 300));
  }
  return r.ok;
}
export async function getCustomerLoyalty(db, acc) {
  // Read Admin-configured order points rate from settings table (default: ₹100 = 1 Pt)
  let spendUnit = 100;
  let ptsPerUnit = 1;
  if (db) {
    try {
      const sr = await db.prepare(
        "SELECT key, value FROM settings WHERE key IN ('loyalty_spend_unit', 'loyalty_pts_per_unit')"
      ).all();
      for (const row of sr.results || []) {
        if (row.key === "loyalty_spend_unit") {
          const n = Number(row.value);
          if (Number.isFinite(n) && n >= 10) spendUnit = Math.round(n);
        } else if (row.key === "loyalty_pts_per_unit") {
          const n = Number(row.value);
          if (Number.isFinite(n) && n >= 0) ptsPerUnit = Math.round(n * 100) / 100;
        }
      }
    } catch {}
  }

  if (!db || !acc || !acc.id) {
    return {
      balance: 0,
      earned_total: 0,
      tier: "Earth Seeker",
      spend_unit: spendUnit,
      pts_per_unit: ptsPerUnit,
      next_reward_at: 25,
      can_redeem_25: false,
      can_redeem_50: false,
      can_redeem_100: false,
      active_vouchers: [],
      profile_complete: false,
    };
  }
  await ensureAuthSchema(db);

  // Order-only points: Admin configurable (default ₹100 = 1 Pt, ZERO welcome/profile/review bonus!)
  let orderPts = 0;
  let orderCount = 0;
  try {
    let r;
    if (acc.phone && acc.email) {
      r = await db.prepare(
        `SELECT total_amount, order_status FROM orders
         WHERE (customer_phone LIKE ? OR LOWER(COALESCE(customer_email, '')) = ?)
           AND LOWER(COALESCE(order_status, '')) != 'cancelled'`
      ).bind(`%${acc.phone}`, acc.email.toLowerCase()).all();
    } else if (acc.phone) {
      r = await db.prepare(
        `SELECT total_amount, order_status FROM orders
         WHERE customer_phone LIKE ? AND LOWER(COALESCE(order_status, '')) != 'cancelled'`
      ).bind(`%${acc.phone}`).all();
    } else if (acc.email) {
      r = await db.prepare(
        `SELECT total_amount, order_status FROM orders
         WHERE LOWER(COALESCE(customer_email, '')) = ? AND LOWER(COALESCE(order_status, '')) != 'cancelled'`
      ).bind(acc.email.toLowerCase()).all();
    }
    const rows = (r && r.results) || [];
    orderCount = rows.length;
    if (ptsPerUnit > 0 && spendUnit > 0) {
      for (const o of rows) {
        orderPts += Math.floor((Number(o.total_amount) || 0) / spendUnit) * ptsPerUnit;
      }
    }
  } catch {}
  orderPts = Math.floor(orderPts);

  const profileComplete = Boolean(acc.name && acc.phone && acc.dob);

  // Ledger adjustments (redemptions are negative points)
  let ledgerDelta = 0;
  let activeVouchers = [];
  try {
    const tx = await db.prepare(
      "SELECT points, reason, coupon_code, created_at FROM customer_loyalty_txns WHERE account_id = ? ORDER BY created_at DESC LIMIT 20"
    ).bind(acc.id).all();
    for (const t of tx.results || []) {
      ledgerDelta += Number(t.points) || 0;
      if (t.coupon_code && Number(t.points) < 0) {
        const cp = await db.prepare(
          "SELECT code, value, min_order, is_active FROM coupons WHERE code = ?"
        ).bind(t.coupon_code).first().catch(() => null);
        if (cp && cp.is_active) {
          activeVouchers.push({
            code: cp.code,
            value: cp.value,
            min_order: cp.min_order,
          });
        }
      }
    }
  } catch {}

  const earnedTotal = orderPts;
  const balance = Math.max(0, earnedTotal + ledgerDelta);
  const tier = earnedTotal >= 150 ? "Sanctuary Elder" : earnedTotal >= 60 ? "Ayurvedic Patron" : "Earth Seeker";
  const nextRewardAt = balance >= 100 ? 100 : balance >= 50 ? 100 : balance >= 25 ? 50 : 25;

  return {
    balance,
    earned_total: earnedTotal,
    tier,
    spend_unit: spendUnit,
    pts_per_unit: ptsPerUnit,
    order_count: orderCount,
    profile_complete: profileComplete,
    next_reward_at: nextRewardAt,
    can_redeem_25: balance >= 25,
    can_redeem_50: balance >= 50,
    can_redeem_100: balance >= 100,
    active_vouchers: activeVouchers,
  };
}


/* ==================== V80 OPS SCHEMA + 24H FREE WHATSAPP & EMAIL DISPATCHER ==================== */
let opsSchemaReady = false;

export async function ensureOpsSchema(db) {
  if (opsSchemaReady || !db) return;
  await ensureAuthSchema(db);

  const alterCols = [
    "ALTER TABLE orders ADD COLUMN confirmed_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN packed_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN dispatched_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN ofd_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN delivered_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN expected_delivery_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN ndr_flag INTEGER DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN ndr_note TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN manifest_id TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN batch_printed_at TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN is_replacement INTEGER DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN parent_order_id TEXT DEFAULT ''",
  ];
  for (const sql of alterCols) {
    try { await db.prepare(sql).run(); } catch {}
  }

  const tables = [
    `CREATE TABLE IF NOT EXISTS courier_manifests (
      id TEXT PRIMARY KEY,
      courier_name TEXT NOT NULL,
      pickup_person TEXT DEFAULT '',
      order_ids_json TEXT DEFAULT '[]',
      awb_list_json TEXT DEFAULT '[]',
      parcel_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS order_claims (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      account_id TEXT DEFAULT '',
      customer_name TEXT DEFAULT '',
      customer_phone TEXT DEFAULT '',
      customer_email TEXT DEFAULT '',
      reason TEXT NOT NULL,
      note TEXT DEFAULT '',
      photos_json TEXT DEFAULT '[]',
      courier_name TEXT DEFAULT '',
      batch_nos TEXT DEFAULT '',
      status TEXT DEFAULT 'open',
      resolution TEXT DEFAULT '',
      refund_ref TEXT DEFAULT '',
      replacement_order_id TEXT DEFAULT '',
      admin_note TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_claims_order ON order_claims(order_id)`,
    `CREATE INDEX IF NOT EXISTS idx_claims_status ON order_claims(status)`,
    `CREATE TABLE IF NOT EXISTS abandoned_checkouts (
      phone TEXT PRIMARY KEY,
      name TEXT DEFAULT '',
      email TEXT DEFAULT '',
      city TEXT DEFAULT '',
      pincode TEXT DEFAULT '',
      items_json TEXT DEFAULT '[]',
      total_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'open',
      updated_at TEXT DEFAULT (datetime('now')),
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS order_wa_logs (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      phone TEXT DEFAULT '',
      event_type TEXT NOT NULL,
      status TEXT DEFAULT 'sent',
      detail TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_wa_logs_order ON order_wa_logs(order_id)`,
  ];
  for (const sql of tables) {
    try { await db.prepare(sql).run(); } catch {}
  }
  opsSchemaReady = true;
}

export function isWhatsAppWindowActive(waWindowUntil) {
  if (!waWindowUntil) return false;
  const raw = String(waWindowUntil).trim();
  const iso = raw.includes("T") ? raw : raw.replace(" ", "T") + "Z";
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && ts > Date.now();
}

export async function findActiveWhatsAppWindow(db, phoneRaw) {
  const ph = cleanPhone(phoneRaw);
  if (!db || !ph) return { active: false, phone: ph, until: "" };
  try {
    const acc = await db.prepare(
      "SELECT phone, wa_window_until FROM customer_accounts WHERE phone = ? LIMIT 1"
    ).bind(ph).first();
    const until = (acc && acc.wa_window_until) || "";
    return { active: isWhatsAppWindowActive(until), phone: ph, until };
  } catch {
    return { active: false, phone: ph, until: "" };
  }
}

export async function dispatchOrderStageNotifications({ env, db, order, items = [], stage, courierName = "", awbNumber = "", siteUrl = "" }) {
  const result = { email_sent: false, email_provider: "none", wa_sent: false, wa_window_active: false };
  if (!order || !stage) return result;
  const st = String(stage).toLowerCase();
  if (!["confirmed", "packed", "dispatched", "out_for_delivery", "delivered"].includes(st)) return result;

  const baseUrl = siteUrl || (env && env.SITE_URL) || "https://drtvv.pages.dev";
  let waCarePhone = (env && env.WHATSAPP_BUSINESS_PHONE) || "";
  try {
    if (db) {
      const row = await db.prepare("SELECT value FROM settings WHERE key = 'whatsapp_phone' LIMIT 1").first();
      if (row && row.value) waCarePhone = String(row.value);
    }
  } catch {}

  const toEmail = cleanEmail(order.customer_email || "");
  if (toEmail) {
    try {
      const emailTpl = buildOrderStageEmail({
        stage: st, order, items, courierName, awbNumber, siteUrl: baseUrl, whatsappPhone: waCarePhone,
      });
      if (emailTpl) {
        const em = await sendTransactionalEmail(env, {
          to: toEmail, subject: emailTpl.subject, html: emailTpl.html, text: emailTpl.text,
        });
        result.email_sent = Boolean(em && em.sent);
        result.email_provider = (em && em.provider) || "none";
      }
    } catch {}
  }

  try {
    const win = await findActiveWhatsAppWindow(db, order.customer_phone);
    result.wa_window_active = win.active;
    if (win.active && win.phone) {
      const waText = buildWhatsAppOrderStageMessage({ stage: st, order, items, courierName, awbNumber });
      if (waText) {
        result.wa_sent = Boolean(await sendWhatsAppReply(env, "91" + win.phone, waText));
        await logOrderWaEvent(db, {
          orderId: order.id,
          phone: win.phone,
          eventType: st,
          status: result.wa_sent ? "sent" : "failed",
          detail: awbNumber ? `AWB ${awbNumber}` : st,
        });
      }
    }
  } catch {}

  return result;
}


export async function verifyMetaSignature(rawBody, signatureHeader, appSecret) {
  if (!appSecret) return true; // Only enforced once WHATSAPP_APP_SECRET is configured in Cloudflare env
  if (!signatureHeader || !String(signatureHeader).startsWith("sha256=")) return false;
  try {
    const provided = String(signatureHeader).slice(7).trim().toLowerCase();
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(String(appSecret)),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(String(rawBody || "")));
    const expected = Array.from(new Uint8Array(sigBuf), (b) => b.toString(16).padStart(2, "0")).join("");
    if (provided.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}


/* ==================== V107 WHATSAPP 24H SESSION LOGS, PDF INVOICE & TIMED ORDER DETAILS ==================== */

export async function logOrderWaEvent(db, { orderId, phone = "", eventType, status = "sent", detail = "" }) {
  if (!db || !orderId || !eventType) return;
  try {
    const id = "wal_" + randomHex(8);
    await db.prepare(
      `INSERT INTO order_wa_logs (id, order_id, phone, event_type, status, detail)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      cleanStr(orderId, 60),
      cleanPhone(phone),
      cleanStr(eventType, 40),
      cleanStr(status, 20),
      cleanStr(detail, 160)
    ).run();
  } catch {}
}

export async function hasOrderWaEventSent(db, orderId, eventType) {
  if (!db || !orderId || !eventType) return false;
  try {
    const row = await db.prepare(
      `SELECT id FROM order_wa_logs WHERE order_id = ? AND event_type = ? AND status = 'sent' LIMIT 1`
    ).bind(cleanStr(orderId, 60), cleanStr(eventType, 40)).first();
    return Boolean(row && row.id);
  } catch {
    return false;
  }
}

export async function getStoreWaSettings(db) {
  const out = {
    brand_name: "DHARATATVA",
    sender_address: "Dharatatva Apothecary, Bicholi Mardana, Indore, MP - 452016",
    gstin: "URP",
    whatsapp_phone: "",
    wa_auto_detail_delay_sec: 18,
  };
  if (!db) return out;
  try {
    const res = await db.prepare(
      `SELECT key, value FROM settings WHERE key IN ('brand_name', 'sender_address', 'gstin', 'whatsapp_phone', 'wa_auto_detail_delay_sec')`
    ).all();
    for (const r of res.results || []) {
      if (r.key === "wa_auto_detail_delay_sec") {
        const n = Number(r.value);
        if (Number.isFinite(n)) out.wa_auto_detail_delay_sec = Math.max(5, Math.min(25, Math.round(n)));
      } else if (r.value) {
        out[r.key] = String(r.value);
      }
    }
  } catch {}
  return out;
}

function pdfAscii(str, maxLen = 96) {
  const cleaned = String(str || "")
    .replace(/₹/g, "Rs. ")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/×/g, "x")
    .replace(/·/g, " - ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen - 3) + "..." : cleaned;
}

function pdfEsc(str) {
  return String(str || "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function pdfMoney(n) {
  const v = Math.round(Number(n) || 0);
  return "Rs. " + v.toLocaleString("en-IN");
}

function wrapAsciiLines(text, maxChars) {
  const words = pdfAscii(text, 300).split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) { cur = w; }
    else if ((cur + " " + w).length <= maxChars) { cur += " " + w; }
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export function buildInvoicePdfBytes(order, items = [], settings = {}) {
  const brand = pdfAscii(settings.brand_name || "DHARATATVA", 40).toUpperCase();
  const sellerAddr = settings.sender_address || "Dharatatva Apothecary, Bicholi Mardana, Indore, MP - 452016";
  const gstin = pdfAscii(settings.gstin || "URP", 32);
  const ordId = pdfAscii(order.id || "DT-ORDER", 40);
  const ordDate = pdfAscii(String(order.created_at || new Date().toISOString()).slice(0, 16), 30);
  const payMode = pdfAscii(order.payment_mode || "UPI", 24).toUpperCase();
  const ordStatus = pdfAscii(String(order.order_status || "PENDING").replace(/_/g, " "), 24).toUpperCase();

  const ops = [];
  const txt = (x, y, size, font, s, rgb = [0.10, 0.16, 0.12]) => {
    ops.push(`BT /${font} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEsc(s)}) Tj ET`);
  };
  const rectFill = (x, y, w, h, rgb) => {
    ops.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  };
  const hLine = (x1, y1, x2, rgb = [0.80, 0.78, 0.72], lw = 0.7) => {
    ops.push(`${lw.toFixed(2)} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y1.toFixed(1)} l S`);
  };

  // Warm parchment page tint
  rectFill(0, 0, 595, 842, [0.985, 0.976, 0.955]);

  // Top Forest Green Brand Header Bar
  rectFill(0, 742, 595, 100, [0.106, 0.231, 0.161]);
  txt(42, 796, 22, "F2", brand, [0.98, 0.96, 0.90]);
  txt(42, 774, 9.5, "F1", "PURE AYURVEDIC APOTHECARY  |  ELEMENTS OF EARTH", [0.88, 0.79, 0.59]);
  txt(42, 756, 8.5, "F1", pdfAscii(sellerAddr, 82), [0.82, 0.87, 0.82]);

  txt(420, 798, 14, "F2", "ORDER INVOICE", [0.96, 0.88, 0.67]);
  txt(420, 780, 9.5, "F2", ordId, [1, 1, 1]);
  txt(420, 765, 8.5, "F1", "Date: " + ordDate, [0.84, 0.90, 0.85]);

  // Order Meta & Customer Block
  rectFill(42, 622, 511, 102, [0.955, 0.942, 0.910]);
  hLine(42, 724, 553, [0.76, 0.68, 0.52], 1.0);

  txt(54, 706, 8.5, "F2", "BILLED & DELIVERED TO", [0.42, 0.30, 0.12]);
  txt(54, 689, 11.5, "F2", pdfAscii(order.customer_name || "Valued Patron", 46), [0.10, 0.16, 0.12]);
  txt(54, 674, 9.5, "F1", "Phone: +91 " + pdfAscii(cleanPhone(order.customer_phone || ""), 16) + (order.customer_email ? "  |  " + pdfAscii(order.customer_email, 36) : ""), [0.22, 0.28, 0.23]);
  const fullAddr = [order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(", ");
  const addrLines = wrapAsciiLines(fullAddr || "India", 58).slice(0, 2);
  addrLines.forEach((ln, idx) => txt(54, 658 - idx * 13, 9, "F1", ln, [0.24, 0.30, 0.25]));

  txt(392, 706, 8.5, "F2", "PAYMENT & TAX INFO", [0.42, 0.30, 0.12]);
  txt(392, 689, 9.5, "F2", "Mode: " + payMode, [0.10, 0.16, 0.12]);
  txt(392, 674, 9.0, "F1", "Status: " + ordStatus, [0.18, 0.36, 0.24]);
  txt(392, 659, 9.0, "F1", "GSTIN: " + gstin, [0.25, 0.30, 0.25]);
  if (order.awb_number) {
    txt(392, 644, 8.5, "F1", "AWB: " + pdfAscii(order.awb_number, 24), [0.18, 0.36, 0.24]);
  }

  // Table Header
  let y = 594;
  rectFill(42, y - 6, 511, 24, [0.145, 0.282, 0.200]);
  txt(52, y + 2, 9, "F2", "#", [0.98, 0.96, 0.90]);
  txt(76, y + 2, 9, "F2", "AYURVEDIC PRODUCT & PACK SIZE", [0.98, 0.96, 0.90]);
  txt(362, y + 2, 9, "F2", "QTY", [0.98, 0.96, 0.90]);
  txt(410, y + 2, 9, "F2", "RATE", [0.98, 0.96, 0.90]);
  txt(482, y + 2, 9, "F2", "AMOUNT", [0.98, 0.96, 0.90]);
  y -= 26;

  let calcSub = 0;
  const rows = (items && items.length) ? items.slice(0, 14) : [{
    product_name: "Dharatatva Ayurvedic Order",
    variant_label: "",
    qty: 1,
    unit_price: order.total_amount || 0,
    line_total: order.total_amount || 0,
  }];

  rows.forEach((it, idx) => {
    const qty = Number(it.qty) || 1;
    const lineTot = Number(it.line_total) || (Number(it.unit_price || 0) * qty);
    const rate = Number(it.unit_price) || Math.round(lineTot / Math.max(1, qty));
    calcSub += lineTot;
    const nameLbl = pdfAscii(
      (it.product_name || "Product") + (it.variant_label ? ` (${it.variant_label})` : ""),
      46
    );
    if (idx % 2 === 1) rectFill(42, y - 7, 511, 22, [0.962, 0.952, 0.928]);
    txt(52, y, 9.2, "F1", String(idx + 1), [0.28, 0.33, 0.28]);
    txt(76, y, 9.4, "F2", nameLbl, [0.10, 0.16, 0.12]);
    txt(368, y, 9.2, "F1", String(qty), [0.14, 0.20, 0.16]);
    txt(410, y, 9.2, "F1", pdfMoney(rate), [0.22, 0.28, 0.23]);
    txt(482, y, 9.4, "F2", pdfMoney(lineTot), [0.10, 0.16, 0.12]);
    hLine(42, y - 7, 553, [0.87, 0.85, 0.80], 0.5);
    y -= 23;
  });

  // Totals Summary Box
  y -= 10;
  const subVal = Number(order.subtotal) || calcSub;
  const discVal = Number(order.discount_amount) || 0;
  const shipVal = Number(order.shipping_fee) || 0;
  const totalVal = Number(order.total_amount) || Math.max(0, subVal - discVal + shipVal);

  const boxTop = y + 8;
  const sumLines = [
    ["Subtotal", pdfMoney(subVal), false],
  ];
  if (discVal > 0) sumLines.push(["Discount / Online Savings", "- " + pdfMoney(discVal), true]);
  sumLines.push(["Shipping & Handling", shipVal > 0 ? pdfMoney(shipVal) : "FREE", false]);

  const boxH = sumLines.length * 18 + 38;
  rectFill(322, boxTop - boxH, 231, boxH, [0.950, 0.938, 0.905]);
  hLine(322, boxTop, 553, [0.76, 0.68, 0.52], 0.9);

  let sy = boxTop - 16;
  for (const [lbl, val, isSave] of sumLines) {
    txt(334, sy, 9.2, "F1", lbl, isSave ? [0.11, 0.45, 0.24] : [0.24, 0.30, 0.25]);
    txt(474, sy, 9.4, "F2", val, isSave ? [0.11, 0.45, 0.24] : [0.10, 0.16, 0.12]);
    sy -= 18;
  }
  hLine(334, sy + 6, 542, [0.70, 0.65, 0.56], 0.8);
  txt(334, sy - 10, 11, "F2", "TOTAL PAYABLE", [0.10, 0.22, 0.15]);
  txt(470, sy - 10, 12.5, "F2", pdfMoney(totalVal), [0.10, 0.22, 0.15]);

  // Footer Authenticity Stamp
  hLine(42, 82, 553, [0.78, 0.72, 0.60], 0.8);
  txt(42, 66, 9, "F2", "CERTIFIED 100% NATURAL  |  SMALL-BATCH AYURVEDIC APOTHECARY", [0.42, 0.30, 0.12]);
  txt(42, 52, 8.2, "F1", "This is a computer-generated order invoice from " + brand + ". No physical signature required.", [0.35, 0.40, 0.36]);
  if (settings.whatsapp_phone) {
    txt(42, 39, 8.2, "F1", "Customer Care WhatsApp: +" + pdfAscii(settings.whatsapp_phone, 18), [0.20, 0.36, 0.24]);
  }

  const streamStr = ops.join("\n");
  const enc = new TextEncoder();
  const streamBytesLen = enc.encode(streamStr).length;

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamBytesLen} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n";
  const parts = [header];
  const offsets = [0];
  let curOffset = enc.encode(header).length;

  for (const obj of objects) {
    offsets.push(curOffset);
    parts.push(obj);
    curOffset += enc.encode(obj).length;
  }

  const xrefStart = curOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  parts.push(xref, trailer);

  return enc.encode(parts.join(""));
}

export async function uploadWhatsAppPdf(env, pdfBytes, filename) {
  if (!env || !env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, mediaId: "", error: "WA credentials missing" };
  }
  try {
    const fd = new FormData();
    fd.append("messaging_product", "whatsapp");
    fd.append("type", "application/pdf");
    fd.append("file", new Blob([pdfBytes], { type: "application/pdf" }), filename);

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/media`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}` },
        body: fd,
      }
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data && data.id) return { ok: true, mediaId: String(data.id), error: "" };
    return { ok: false, mediaId: "", error: (data && data.error && data.error.message) || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, mediaId: "", error: String(err && err.message || "Upload error") };
  }
}

export async function sendWhatsAppDocument(env, toPhoneWithCc, mediaId, filename, caption = "") {
  if (!env || !env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID || !mediaId) {
    return { ok: false, error: "WA document params missing" };
  }
  const cleanTo = String(toPhoneWithCc || "").replace(/\D/g, "");
  if (cleanTo.length < 10) return { ok: false, error: "Invalid phone" };
  const fullTo = cleanTo.length === 10 ? "91" + cleanTo : cleanTo;

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: fullTo,
          type: "document",
          document: {
            id: mediaId,
            filename: filename || "Dharatatva-Invoice.pdf",
            caption: caption || "",
          },
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, error: "" };
    return { ok: false, error: (data && data.error && data.error.message) || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: String(err && err.message || "Document send error") };
  }
}

export function buildWhatsAppTextInvoice(order, items = [], settings = {}) {
  const fn = String(order.customer_name || "Patron").trim().split(/\s+/)[0] || "Patron";
  const lines = (items || []).map((it, i) =>
    `${i + 1}. ${it.product_name || "Product"}${it.variant_label ? ` (${it.variant_label})` : ""} x${it.qty || 1} — ₹${Math.round(Number(it.line_total) || 0).toLocaleString("en-IN")}`
  );
  return [
    `🧾 *DHARATATVA · OFFICIAL ORDER INVOICE*`,
    `Order ID: *${order.id}*`,
    `Patron: *${order.customer_name || fn}*`,
    `Date: ${String(order.created_at || "").slice(0, 16)}`,
    ``,
    lines.length ? lines.join("\n") : `• Ayurvedic Order Items`,
    ``,
    `💳 Payment: *${order.payment_mode || "UPI"}*`,
    `💰 Total Payable: *₹${Math.round(Number(order.total_amount) || 0).toLocaleString("en-IN")}*`,
    `📍 ${[order.address_line, order.city, order.pincode].filter(Boolean).join(", ")}`,
    ``,
    `_100% Natural · Small-Batch Ayurvedic Apothecary_ 🌿`,
  ].join("\n");
}

function estimateEtaLineFromPin(pinRaw) {
  const pin = String(pinRaw || "").replace(/\D/g, "");
  if (pin.length !== 6) return "Estimated delivery: 2–5 days";
  const p2 = Number(pin.slice(0, 2));
  if (pin.slice(0, 3) === "452") return "Indore Local Priority Delivery: 1–2 days";
  if (p2 >= 45 && p2 <= 48) return "MP Dispatch from Indore: 2–3 days";
  if ((p2 >= 40 && p2 <= 44) || (p2 >= 30 && p2 <= 39) || (p2 >= 11 && p2 <= 28)) return "Estimated Delivery from Indore: 3–4 days";
  return "Estimated Delivery from Indore: 4–6 days";
}

export function buildWhatsAppOrderDetailsFollowup(order, items = [], siteUrl = "") {
  const fn = String(order.customer_name || "Patron").trim().split(/\s+/)[0] || "Patron";
  const itemLines = (items || []).map((it) =>
    `• *${it.product_name || "Product"}*${it.variant_label ? ` (${it.variant_label})` : ""} × ${it.qty || 1}`
  );
  const eta = estimateEtaLineFromPin(order.pincode);
  const addr = [order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(", ");
  const trackUrl = siteUrl ? `${String(siteUrl).replace(/\/+$/, "")}/#account` : "";

  return [
    `🙏 *Namasté, ${fn} ji!*`,
    `Aapka order *#${order.id}* ab hamare *Fresh Batch QC & Packing* queue mein aa gaya hai 🌿`,
    ``,
    `*Aapke Ritual Items:*`,
    itemLines.length ? itemLines.join("\n") : `• Your Dharatatva Ritual`,
    ``,
    `🚚 *${eta}*`,
    `📍 ${addr}`,
    `💳 ${order.payment_mode || "UPI"} · Total *₹${Math.round(Number(order.total_amount) || 0).toLocaleString("en-IN")}*`,
    ``,
    `Jaise hi aapka parcel pack aur dispatch hoga, *live courier AWB tracking link* seedha yahin WhatsApp par aa jayega.${trackUrl ? `\n\n🔗 Track anytime: ${trackUrl}` : ""}`,
  ].join("\n");
}

export async function sendOrderInvoiceViaWhatsApp({ env, db, order, items = [], toPhoneRaw = "", settings = null }) {
  const ph = cleanPhone(toPhoneRaw || order.customer_phone);
  if (!ph) return { sent: false, mode: "none", error: "Invalid phone" };
  const cfg = settings || (await getStoreWaSettings(db));
  const toFull = String(toPhoneRaw || "").replace(/\D/g, "").length > 10 ? String(toPhoneRaw).replace(/\D/g, "") : ("91" + ph);
  const filename = `Dharatatva-Invoice-${String(order.id || "Order").replace(/[^A-Za-z0-9_-]/g, "")}.pdf`;
  const fn = String(order.customer_name || "Patron").trim().split(/\s+/)[0] || "Patron";
  const caption = `🙏 Dhanyavaad ${fn} ji! Yeh raha aapke Order *#${order.id}* ka official PDF Invoice 🌿`;

  let sent = false;
  let mode = "none";
  let errMsg = "";

  try {
    const pdfBytes = buildInvoicePdfBytes(order, items, cfg);
    const up = await uploadWhatsAppPdf(env, pdfBytes, filename);
    if (up.ok && up.mediaId) {
      const docRes = await sendWhatsAppDocument(env, toFull, up.mediaId, filename, caption);
      if (docRes.ok) {
        sent = true;
        mode = "pdf";
      } else {
        errMsg = docRes.error || "Document send failed";
      }
    } else {
      errMsg = up.error || "Media upload failed";
    }
  } catch (err) {
    errMsg = String(err && err.message || "PDF error");
  }

  // Automatic clean text-invoice fallback if PDF upload/document send failed
  if (!sent) {
    const txtInv = buildWhatsAppTextInvoice(order, items, cfg);
    const txtOk = Boolean(await sendWhatsAppReply(env, toFull, txtInv));
    if (txtOk) {
      sent = true;
      mode = "text_fallback";
    }
  }

  await logOrderWaEvent(db, {
    orderId: order.id,
    phone: ph,
    eventType: "invoice_pdf",
    status: sent ? "sent" : "failed",
    detail: sent ? mode : (errMsg || "send_failed"),
  });

  return { sent, mode, error: sent ? "" : errMsg };
}
