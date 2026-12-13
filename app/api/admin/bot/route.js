import { isAdmin } from "../../../../lib/auth";
import { load, save } from "../../../../lib/hf";
import { tgcall, syncWebhook } from "../../../../lib/tg";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const d = await load(), t = d.cfg?.tgToken || process.env.TG_TOKEN, me = await tgcall(t, "getMe"), w = await tgcall(t, "getWebhookInfo");
  return Response.json({ username: me.result?.username || null, source: d.cfg?.tgToken ? "ওয়েবসাইট থেকে সেট" : "সার্ভার সেটিংস", webhook: w.result?.url || "", pending: w.result?.pending_update_count ?? 0, lastError: w.result?.last_error_message || "" });
}
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const b = await req.json(), origin = new URL(req.url).origin, d = await load();
  let t = d.cfg?.tgToken || process.env.TG_TOKEN;
  if (b.action === "token") {
    const nt = String(b.token || "").trim(), me = await tgcall(nt, "getMe");
    if (!me.ok) return Response.json({ error: "Token ঠিক নয়" }, { status: 400 });
    d.cfg.tgToken = nt; await save(d); t = nt;
  }
  const r = await syncWebhook(origin, t); return Response.json({ ok: !!r.ok, error: r.ok ? null : r.description });
}
