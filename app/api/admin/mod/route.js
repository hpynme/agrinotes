import { isAdmin, claimCode } from "../../../../lib/auth";
import { loadJson, putJson } from "../../../../lib/hf";
import { tgcall, syncMod } from "../../../../lib/tg";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const m = await loadJson("mod.json", {}), t = m.token || process.env.MOD_TOKEN;
  if (!t) return Response.json({ configured: false, claim: claimCode() });
  const [me, w] = await Promise.all([tgcall(t, "getMe"), tgcall(t, "getWebhookInfo")]);
  return Response.json({ configured: true, username: me.result?.username || null, webhook: !!w.result?.url, lastError: w.result?.last_error_message || "", owner: !!m.owner, claim: claimCode(), channels: m.channels || [], active: m.active || null, bans: (m.log || []).filter(x => x.act === "ban").length });
}
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const b = await req.json(), origin = new URL(req.url).origin, m = await loadJson("mod.json", {});
  if (b.action === "token") {
    const nt = String(b.token || "").trim(), me = await tgcall(nt, "getMe"); if (!me.ok) return Response.json({ error: "Token ঠিক নয়" }, { status: 400 });
    if (m.token && m.token.split(":")[0] !== nt.split(":")[0]) { m.owner = null; m.channels = []; m.active = null; }
    m.token = nt; await putJson("mod.json", m); const r = await syncMod(origin, nt); return Response.json({ ok: !!r.ok, error: r.description });
  }
  const t = m.token || process.env.MOD_TOKEN; if (!t) return Response.json({ error: "আগে token দাও" }, { status: 400 });
  if (b.action === "sync") { const r = await syncMod(origin, t); return Response.json({ ok: !!r.ok, error: r.description }); }
  if (b.action === "resetOwner") { m.owner = null; await putJson("mod.json", m); return Response.json({ ok: true }); }
  if (b.action === "dropChannel") { m.channels = (m.channels || []).filter(c => c.id !== b.id); if (m.active === b.id) m.active = m.channels[0]?.id || null; await putJson("mod.json", m); return Response.json({ ok: true }); }
  if (b.action === "remove") { await tgcall(t, "deleteWebhook", {}); delete m.token; m.owner = null; await putJson("mod.json", m); return Response.json({ ok: true }); }
  return Response.json({ error: "?" }, { status: 400 });
}
