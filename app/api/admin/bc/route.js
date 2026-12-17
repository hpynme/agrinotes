import { isAdmin, bcClaim } from "../../../../lib/auth";
import { loadJson, putJson } from "../../../../lib/hf";
import { tgcall, syncBc } from "../../../../lib/tg";
import { login } from "../../../../lib/gram";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const E = { PHONE_NUMBER_INVALID: "ফোন নম্বর ঠিক নয় (+88017… এভাবে দেশ কোডসহ লেখো)", PHONE_CODE_INVALID: "কোড ভুল", PHONE_CODE_EXPIRED: "কোডের মেয়াদ শেষ, আবার কোড পাঠাও", PASSWORD_HASH_INVALID: "2FA পাসওয়ার্ড ভুল", API_ID_INVALID: "api_id বা api_hash ভুল", FLOOD: "Telegram কিছুক্ষণ থামতে বলছে, একটু পরে চেষ্টা করো", PHONE_PASSWORD_FLOOD: "অনেকবার চেষ্টা হয়েছে, একটু পরে করো" };
const em = e => { const m = String(e?.errorMessage || e?.message || ""); const k = Object.keys(E).find(x => m.includes(x)); return k ? E[k] : "ব্যর্থ: " + m.slice(0, 120); };
const state = async cfg => { const t = cfg.token || process.env.BC_TOKEN; let bot = null, hook = false; if (t) { const [me, w] = await Promise.all([tgcall(t, "getMe"), tgcall(t, "getWebhookInfo")]); bot = me.result?.username || null; hook = !!w.result?.url; } return { bot, hook, owner: !!cfg.owner, claim: bcClaim(), api: !!(cfg.api?.id && cfg.api?.hash), apiId: cfg.api?.id || "", step: cfg.session ? "done" : cfg.login ? (cfg.login.need2fa ? "2fa" : "code") : "none", me: cfg.me || null, posts: (cfg.posts || []).length, targets: (cfg.targets || []).length }; };
export async function GET() { if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 }); return Response.json(await state(await loadJson("bc.json", {}))); }
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const b = await req.json(), cfg = await loadJson("bc.json", {}), origin = new URL(req.url).origin;
  try {
    if (b.action === "api") { cfg.api = { id: String(b.id || "").trim(), hash: String(b.hash || "").trim() }; await putJson("bc.json", cfg); }
    else if (b.action === "sendCode") {
      if (!cfg.api?.id || !cfg.api?.hash) return Response.json({ error: "আগে api_id আর api_hash সেভ করো" }, { status: 400 });
      const phone = String(b.phone || "").replace(/[\s-]/g, ""); const r = await login.sendCode(cfg, phone);
      cfg.login = { phone, hash: r.hash, sess: r.sess }; await putJson("bc.json", cfg);
    } else if (b.action === "verify") {
      if (!cfg.login) return Response.json({ error: "আগে কোড পাঠাও" }, { status: 400 });
      const r = await login.verify(cfg, cfg.login, cfg.login.need2fa ? "" : b.code, b.password);
      if (r.need2fa) { cfg.login.sess = r.sess; cfg.login.need2fa = true; await putJson("bc.json", cfg); return Response.json({ ok: true, need2fa: true }); }
      cfg.session = r.session; cfg.me = r.me; delete cfg.login; await putJson("bc.json", cfg);
    } else if (b.action === "cancelLogin") { delete cfg.login; await putJson("bc.json", cfg); }
    else if (b.action === "logout") { delete cfg.session; delete cfg.me; delete cfg.login; await putJson("bc.json", cfg); }
    else if (b.action === "token") { const nt = String(b.token || "").trim(), me = await tgcall(nt, "getMe"); if (!me.ok) return Response.json({ error: "Token ঠিক নয়" }, { status: 400 }); cfg.token = nt; cfg.botUser = me.result.username; await putJson("bc.json", cfg); const r = await syncBc(origin, nt); return Response.json({ ok: !!r.ok }); }
    else if (b.action === "sync") { const t = cfg.token || process.env.BC_TOKEN; if (!t) return Response.json({ error: "Token নেই" }, { status: 400 }); const me = await tgcall(t, "getMe"); if (me.ok && cfg.botUser !== me.result.username) { cfg.botUser = me.result.username; await putJson("bc.json", cfg); } const r = await syncBc(origin, t); return Response.json({ ok: !!r.ok, error: r.description }); }
    else if (b.action === "resetOwner") { cfg.owner = null; await putJson("bc.json", cfg); }
    return Response.json({ ok: true });
  } catch (e) { return Response.json({ error: em(e) }, { status: 400 }); }
}
