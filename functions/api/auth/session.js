import {
  jsonRes, ensureAuthSchema, getAuthenticatedAccount,
  serializeAccount, getCustomerAddresses
} from "../../_lib/customer-auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonRes({ ok: false, error: "DB missing" }, 500);
  await ensureAuthSchema(env.DB);
  const acc = await getAuthenticatedAccount(request, env);
  if (!acc) {
    return jsonRes({ ok: true, authenticated: false, account: null, addresses: [] });
  }
  const addresses = await getCustomerAddresses(env.DB, acc);
  return jsonRes({
    ok: true,
    authenticated: true,
    account: serializeAccount(acc),
    addresses,
  });
}
