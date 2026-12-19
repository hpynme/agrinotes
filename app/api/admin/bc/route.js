import { isAdmin, bcClaim } from "../../../../lib/auth";
import { loadJson, putJson, save } from "../../../../lib/hf";
import { legacyWs } from "../../../../lib/bc";
import { tgcall, syncBc } from "../../../../lib/tg";
import { login } from "../../../../lib/gram";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const E = { PHONE_NUMBER_INVALID: "ফোন নম্বর ঠিক নয় (+88017… এভাবে দেশ কোডসহ লেখো)", PHONE_CODE_INVALID: "কোড ভুল", PHONE_CODE_EXPIRED: "কোডের মেয়াদ শেষ, আবার কোড পাঠাও", PASSWORD_HASH_INVALID: "2FA পাসওয়ার্ড ভুল", API_ID_INVALID: "api_id বা api_hash ভুল", FLOOD: "Telegram কিছুক্ষণ থামতে বলছে, একটু পরে চেষ্টা করো", PHONE_PASSWORD_FLOOD: "অনেকবার চেষ্টা হয়েছে, একটু পরে করো" };
const em = e => { const m = String(e?.errorMessage || e?.message || ""); const k = Object.keys(E).find(x => m.includes(x)); return k ? E[k] : "ব্যর্থ: " + m.slice(0, 120); };
const W = id => `bcw_${id}.json`;
const wsOf = async g => { if (!g.owner) return null; const lw = legacyWs(g); const ws = { ...(await loadJson(W(g.owner), {})), ...(lw || {}) }; return ws; };
const state = async (g, cfg) => { const t = g.token || process.env.BC_TOKEN; let bot = null, hook = false; if (t) { const [me, w] = await Promise.all([tgcall(t, "getMe"), tgcall(t, "getWebhookInfo")]); bot = me.result?.username || null; hook = !!w.result?.url; } return { bot, hook, owner: !!g.owner, api: !!(cfg.api?.id && cfg.api?.hash), apiId: cfg.api?.id || "", step: cfg.session ? "done" : cfg.login ? (cfg.login.need2fa ? "2fa" : "code") : "none", me: cfg.me || null, posts: (cfg.posts || []).length, targets: (cfg.targets || []).length, users: (g.allowed || []).map(id => ({ id, name: g.names?.[id] || "" })) }; };
export async function GET() { if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 }); const g = await loadJson("bc.json", {}); return Response.json(await state(g, (await wsOf(g)) || {})); }
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const b = await req.json(), g = await loadJson("bc.json", {}), origin = new URL(req.url).origin, t0 = g.token || process.env.BC_TOKEN;
  try {
    if (b.action === "token") { const nt = String(b.token || "").trim(), me = await tgcall(nt, "getMe"); if (!me.ok) return Response.json({ error: "Token ঠিক নয়" }, { status: 400 }); g.token = nt; g.botUser = me.result.username; await putJson("bc.json", g); const r = await syncBc(origin, nt); return Response.json({ ok: !!r.ok }); }
    if (b.action === "sync") { if (!t0) return Response.json({ error: "Token নেই" }, { status: 400 }); const me = await tgcall(t0, "getMe"); if (me.ok && g.botUser !== me.result.username) { g.botUser = me.result.username; await putJson("bc.json", g); } const r = await syncBc(origin, t0); return Response.json({ ok: !!r.ok, error: r.description }); }
    if (b.action === "resetOwner") { g.owner = null; await putJson("bc.json", g); return Response.json({ ok: true }); }
    if (b.action === "addUser") { const id = Number(b.id); if (!/^\d{5,}$/.test(String(b.id)) || id === g.owner) return Response.json({ error: "ID ঠিক নয়" }, { status: 400 }); g.allowed = g.allowed || []; if (!g.allowed.includes(id)) g.allowed.push(id); await putJson("bc.json", g); if (t0) await tgcall(t0, "sendMessage", { chat_id: id, text: "✅ অ্যাডমিন তোমাকে এই বট ব্যবহারের অনুমতি দিয়েছে। /start চাপো, তারপর 🔑 লগইন করো।" }); return Response.json({ ok: true }); }
    if (b.action === "removeUser") { const id = Number(b.id); g.allowed = (g.allowed || []).filter(x => x !== id); await putJson("bc.json", g); for (const f of [W(id), `bcjob_${id}.json`]) { try { await save(null, [], [f]); } catch {} } return Response.json({ ok: true }); }
    const ws = await wsOf(g); if (!ws) return Response.json({ error: "আগে বটে গিয়ে /start চাপো (তুমি মালিক হবে)" }, { status: 400 });
    const keep = async () => { await putJson(W(g.owner), ws); await putJson("bc.json", g); };
    if (b.action === "api") { ws.api = { id: String(b.id || "").trim(), hash: String(b.hash || "").trim() }; await keep(); }
    else if (b.action === "sendCode") {
      if (!ws.api?.id || !ws.api?.hash) return Response.json({ error: "আগে api_id আর api_hash সেভ করো" }, { status: 400 });
      ws.botUser = g.botUser; const phone = String(b.phone || "").replace(/[\s-]/g, ""); const r = await login.sendCode(ws, phone);
      ws.login = { phone, hash: r.hash, sess: r.sess }; await keep();
    } else if (b.action === "verify") {
      if (!ws.login) return Response.json({ error: "আগে কোড পাঠাও" }, { status: 400 });
      const r = await login.verify(ws, ws.login, ws.login.need2fa ? "" : b.code, b.password);
      if (r.need2fa) { ws.login.sess = r.sess; ws.login.need2fa = true; await keep(); return Response.json({ ok: true, need2fa: true }); }
      ws.session = r.session; ws.me = r.me; delete ws.login; await keep();
    } else if (b.action === "cancelLogin") { delete ws.login; await keep(); }
    else if (b.action === "logout") { delete ws.session; delete ws.me; delete ws.login; await keep(); }
    return Response.json({ ok: true });
  } catch (e) { return Response.json({ error: em(e) }, { status: 400 }); }
}
