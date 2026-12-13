import { setupKey } from "../../../lib/auth";
import { load } from "../../../lib/hf";
import { syncWebhook } from "../../../lib/tg";
export async function GET(req) {
  const u = new URL(req.url); if (u.searchParams.get("key") !== setupKey()) return new Response("no", { status: 401 });
  const d = await load(), out = [{ id: "main", token: d.cfg?.tgToken || process.env.TG_TOKEN }, ...(d.cfg?.bots || [])];
  const res = []; for (const b of out) res.push((await syncWebhook(u.origin, b.token, b.id)).ok);
  return Response.json({ ok: res.every(Boolean), bots: res.length });
}
