import { hook, claimCode } from "../../../lib/auth";
import { loadJson, putJson } from "../../../lib/hf";
import { handleMod } from "../../../lib/mod";
export const maxDuration = 30;
export async function POST(req) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== hook()) return new Response("no", { status: 401 });
  const u = await req.json(), m = await loadJson("mod.json", {}), token = m.token || process.env.MOD_TOKEN;
  if (!token) return new Response("no bot", { status: 404 });
  const before = JSON.stringify(m);
  const tg = (method, body) => fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }).then(r => r.json()).catch(() => ({ ok: false, description: "network" }));
  try { await handleMod(u, m, tg, claimCode()); } catch (e) { const c = u.message?.chat?.id || u.callback_query?.message?.chat?.id; if (c && m.owner === (u.message?.from?.id || u.callback_query?.from?.id)) await tg("sendMessage", { chat_id: c, text: "⚠️ " + String(e.message).slice(0, 200) }); }
  if (JSON.stringify(m) !== before) { try { await putJson("mod.json", m); } catch {} }
  return Response.json({ ok: true });
}
