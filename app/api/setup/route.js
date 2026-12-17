import { setupKey } from "../../../lib/auth";
import { load } from "../../../lib/hf";
import { syncWebhook, syncMod, syncBc } from "../../../lib/tg";
import { loadJson } from "../../../lib/hf";
export async function GET(req) {
  const u = new URL(req.url); if (u.searchParams.get("key") !== setupKey()) return new Response("no", { status: 401 });
  const d = await load(), out = [{ id: "main", token: d.cfg?.tgToken || process.env.TG_TOKEN }, ...(d.cfg?.bots || [])];
  const res = []; for (const b of out) res.push((await syncWebhook(u.origin, b.token, b.id)).ok);
  const mt = (await loadJson("mod.json", {})).token || process.env.MOD_TOKEN; if (mt) res.push((await syncMod(u.origin, mt)).ok);
  const bt = (await loadJson("bc.json", {})).token || process.env.BC_TOKEN; if (bt) res.push((await syncBc(u.origin, bt)).ok);
  return Response.json({ ok: res.every(Boolean), bots: res.length });
}
