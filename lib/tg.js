import { hook } from "./auth";
export async function tgcall(token, m, b) { const r = await fetch(`https://api.telegram.org/bot${token}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }); return r.json(); }
export async function syncWebhook(origin, token, id = "main") {
  const r = await tgcall(token, "setWebhook", { url: `${origin}/api/telegram?b=${id}`, secret_token: hook(), allowed_updates: ["message", "callback_query"] });
  await tgcall(token, "setMyCommands", { commands: [{ command: "start", description: "মেনু" }, { command: "active", description: "এখন কোথায় ছবি যাচ্ছে" }] });
  return r;
}
export async function syncMod(origin, token) {
  const r = await tgcall(token, "setWebhook", { url: origin + "/api/modbot", secret_token: hook(), allowed_updates: ["message", "callback_query", "my_chat_member", "chat_member", "chat_join_request"] });
  await tgcall(token, "setMyCommands", { commands: [{ command: "ban", description: "ব্যান করো" }, { command: "unban", description: "আনব্যান" }, { command: "kick", description: "কিক" }, { command: "demote", description: "admin সরাও" }, { command: "promote", description: "admin বানাও" }, { command: "admins", description: "admin তালিকা" }, { command: "channels", description: "চ্যানেল বদলাও" }, { command: "setchannel", description: "চ্যানেল সেট করো" }, { command: "banned", description: "ব্যান লগ" }, { command: "help", description: "সাহায্য" }] });
  return r;
}
export async function syncBc(origin, token) {
  const r = await tgcall(token, "setWebhook", { url: origin + "/api/bcast", secret_token: hook(), allowed_updates: ["message", "callback_query"] });
  await tgcall(token, "setMyCommands", { commands: [{ command: "start", description: "মেনু" }, { command: "send", description: "Active পোস্ট এখনই সব চ্যাটে পাঠাও" }] });
  return r;
}
