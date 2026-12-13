import { isAdmin } from "../../../../lib/auth";
import { load, save, rid } from "../../../../lib/hf";
import { tgcall, syncWebhook } from "../../../../lib/tg";
export const dynamic = "force-dynamic";
const botsOf = d => [{ id: "main", main: true, token: d.cfg?.tgToken || process.env.TG_TOKEN }, ...(d.cfg?.bots || []).map(b => ({ ...b, main: false }))];
export async function GET() {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const d = await load();
  const bots = await Promise.all(botsOf(d).map(async b => { const [me, w] = await Promise.all([tgcall(b.token, "getMe"), tgcall(b.token, "getWebhookInfo")]); return { id: b.id, main: b.main, username: me.result?.username || null, webhook: !!w.result?.url, pending: w.result?.pending_update_count ?? 0, lastError: w.result?.last_error_message || "" }; }));
  return Response.json({ bots });
}
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const b = await req.json(), origin = new URL(req.url).origin, d = await load(), nt = String(b.token || "").trim();
  if (b.action === "token" || b.action === "add") {
    const me = await tgcall(nt, "getMe"); if (!me.ok) return Response.json({ error: "Token ঠিক নয়" }, { status: 400 });
    if (b.action === "token") { d.cfg.tgToken = nt; await save(d); const r = await syncWebhook(origin, nt, "main"); return Response.json({ ok: !!r.ok, error: r.description }); }
    if (botsOf(d).some(x => String(x.token).split(":")[0] === nt.split(":")[0])) return Response.json({ error: "এই বট আগেই যোগ করা আছে" }, { status: 400 });
    const bot = { id: rid(), token: nt }; d.cfg.bots.push(bot); await save(d);
    const r = await syncWebhook(origin, nt, bot.id); return Response.json({ ok: !!r.ok, error: r.description });
  }
  if (b.action === "remove") {
    const bot = d.cfg.bots.find(x => x.id === b.id); if (!bot) return Response.json({ error: "পাওয়া যায়নি" }, { status: 404 });
    await tgcall(bot.token, "deleteWebhook", {}); d.cfg.bots = d.cfg.bots.filter(x => x.id !== b.id); await save(d); return Response.json({ ok: true });
  }
  let ok = true; for (const x of botsOf(d)) { const r = await syncWebhook(origin, x.token, x.id); ok = ok && !!r.ok; }
  return Response.json({ ok });
}
