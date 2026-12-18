import { jsonResponse, requireAdmin } from "../../_lib/auth.js";

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const [kpi, lowStock, refillDue, recentOrders, settingsRes] = await Promise.all([
    env.DB.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN order_status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN date(created_at) = date('now') AND order_status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS today_revenue,
        COUNT(*) AS total_orders,
        SUM(CASE WHEN order_status IN ('pending', 'confirmed', 'packed') THEN 1 ELSE 0 END) AS open_orders,
        (SELECT COUNT(*) FROM products WHERE is_active = 1) AS active_products,
        (SELECT COUNT(*) FROM customers) AS total_customers
      FROM orders
    `).first(),
    env.DB.prepare(
      "SELECT id, name, category_id, stock_qty, low_stock_threshold FROM products WHERE stock_qty <= low_stock_threshold ORDER BY stock_qty ASC LIMIT 12"
    ).all(),
    env.DB.prepare(
      `SELECT phone, name, total_orders, total_spent, last_order_at
       FROM customers
       WHERE last_order_at IS NOT NULL AND julianday('now') - julianday(last_order_at) >= 25
       ORDER BY last_order_at ASC LIMIT 20`
    ).all(),
    env.DB.prepare(
      "SELECT id, customer_name, customer_phone, total_amount, payment_mode, payment_status, order_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8"
    ).all(),
    env.DB.prepare("SELECT key, value FROM settings").all(),
  ]);

  const settings = {};
  for (const s of settingsRes.results || []) settings[s.key] = s.value;

  return jsonResponse({
    ok: true,
    kpi: kpi || {},
    low_stock: lowStock.results || [],
    refill_due: refillDue.results || [],
    recent_orders: recentOrders.results || [],
    settings,
  });
}
