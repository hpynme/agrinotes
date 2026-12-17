import { waitUntil } from "@vercel/functions";
import { hook, bcClaim } from "../../../lib/auth";
import { loadJson, putJson, rid } from "../../../lib/hf";
import { handleBc, runJob } from "../../../lib/bc";
import { gram, why } from "../../../lib/gram";
export const maxDuration = 300;
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function POST(req) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== hook()) return new Response("no", { status: 401 });
  const u = await req.json(), cfg = await loadJson("bc.json", {}), token = cfg.token || process.env.BC_TOKEN;
  if (!token) return new Response("no bot", { status: 404 });
  const tg = (m, b) => fetch(`https://api.telegram.org/bot${token}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }).then(r => r.json()).catch(() => ({ ok: false }));
  if (!cfg.botUser) { const me = await tg("getMe"); cfg.botUser = me.result?.username; }
  const before = JSON.stringify(cfg), curJob = await loadJson("bcjob.json", null);
  const io = { tg, gram, rid, why, sleep, claim: bcClaim(), curJob, now: () => Math.floor(Date.now() / 1000), budget: 255000, saveJob: j => putJson("bcjob.json", j) };
  let res;
  try { res = await handleBc(u, cfg, io); }
  catch (e) { const c = u.message?.chat?.id || u.callback_query?.message?.chat?.id; if (c && cfg.owner && cfg.owner === (u.message?.from?.id || u.callback_query?.from?.id)) await tg("sendMessage", { chat_id: c, text: "⚠️ " + why(e) }); }
  if (JSON.stringify(cfg) !== before) { try { await putJson("bc.json", cfg); } catch {} }
  if (res?.job) { await putJson("bcjob.json", res.job); waitUntil(runJob(cfg, res.job, io)); }
  return Response.json({ ok: true });
}
