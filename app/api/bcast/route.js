import { waitUntil } from "@vercel/functions";
import { hook } from "../../../lib/auth";
import { loadJson, putJson, save, rid } from "../../../lib/hf";
import { routeBc, runJob, legacyWs } from "../../../lib/bc";
import { gram, why, login } from "../../../lib/gram";
export const maxDuration = 300;
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function POST(req) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== hook()) return new Response("no", { status: 401 });
  const u = await req.json(), g = await loadJson("bc.json", {}), token = g.token || process.env.BC_TOKEN;
  if (!token) return new Response("no bot", { status: 404 });
  const tg = (m, b) => fetch(`https://api.telegram.org/bot${token}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }).then(r => r.json()).catch(() => ({ ok: false }));
  if (!g.botUser) { const me = await tg("getMe"); g.botUser = me.result?.username; }
  const uid = (u.message || u.callback_query)?.from?.id, gBefore = JSON.stringify(g), cache = {}, before = {}, dropped = [];
  const store = { get: async id => { if (!cache[id]) { cache[id] = await loadJson(`bcw_${id}.json`, {}); before[id] = JSON.stringify(cache[id]); } return cache[id]; }, del: async id => { delete cache[id]; delete before[id]; dropped.push(id); } };
  if (g.owner) { const lw = legacyWs(g); if (lw) { cache[g.owner] = { ...(await loadJson(`bcw_${g.owner}.json`, {})), ...lw }; before[g.owner] = ""; } }
  const io = { tg, gram, login, rid, why, sleep, now: () => Math.floor(Date.now() / 1000), budget: 255000, loadJob: id => loadJson(`bcjob_${id}.json`, null), saveJob: j => putJson(`bcjob_${uid}.json`, j) };
  let res;
  try { res = await routeBc(u, g, store, io); }
  catch (e) { const c = u.message?.chat?.id || u.callback_query?.message?.chat?.id; if (c) await tg("sendMessage", { chat_id: c, text: "⚠️ " + why(e) }); }
  try {
    if (JSON.stringify(g) !== gBefore) await putJson("bc.json", g);
    for (const id of Object.keys(cache)) if (JSON.stringify(cache[id]) !== before[id]) await putJson(`bcw_${id}.json`, cache[id]);
    for (const id of dropped) for (const f of [`bcw_${id}.json`, `bcjob_${id}.json`]) { try { await save(null, [], [f]); } catch {} }
  } catch {}
  if (res?.job) { await putJson(`bcjob_${uid}.json`, res.job); waitUntil(runJob(res.ws, res.job, io)); }
  return Response.json({ ok: true });
}
