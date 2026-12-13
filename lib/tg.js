import { hook } from "./auth";
export async function tgcall(token, m, b) { const r = await fetch(`https://api.telegram.org/bot${token}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }); return r.json(); }
export async function syncWebhook(origin, token, id = "main") {
  const r = await tgcall(token, "setWebhook", { url: `${origin}/api/telegram?b=${id}`, secret_token: hook(), allowed_updates: ["message", "callback_query"] });
  await tgcall(token, "setMyCommands", { commands: [{ command: "start", description: "মেনু" }, { command: "active", description: "এখন কোথায় ছবি যাচ্ছে" }] });
  return r;
}
