import { setupKey } from "../../../lib/auth";
import { load } from "../../../lib/hf";
import { syncWebhook } from "../../../lib/tg";
export async function GET(req) {
  const u = new URL(req.url); if (u.searchParams.get("key") !== setupKey()) return new Response("no", { status: 401 });
  const d = await load(); return Response.json(await syncWebhook(u.origin, d.cfg?.tgToken || process.env.TG_TOKEN));
}
