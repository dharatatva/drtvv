import { buildAuthOtpEmail } from "./email-templates.js";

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
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) return false;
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
