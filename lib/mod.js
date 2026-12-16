const NOCH = "আগে চ্যানেল সেট করো:\n/setchannel @username\nঅথবা চ্যানেলের যেকোনো একটা পোস্ট আমাকে ফরোয়ার্ড করো।\n(বটকে আগে ওই চ্যানেলের admin বানাতে হবে)";
const MAP = [
  [/can't remove chat owner|owner/i, "এটা চ্যানেলের মালিক, এর ওপর কিছু করা যায় না।"],
  [/user is an administrator|can't.*administrator|CHAT_ADMIN_REQUIRED.*admin/i, "এই ব্যক্তি admin। শুধু বটের নিজে বানানো admin-কেই বট নামাতে পারে। অন্যদের চ্যানেলের সেটিংস থেকে নামাও।"],
  [/not enough rights|need administrator rights|CHAT_ADMIN_REQUIRED|rights/i, "বটের যথেষ্ট অধিকার নেই। চ্যানেলের admin সেটিংসে বটকে ban/add subscribers আর add new admins অধিকার দাও।"],
  [/PARTICIPANT_ID_INVALID|user not found|USER_ID_INVALID/i, "এই user ID পাওয়া যায়নি।"],
  [/USER_NOT_PARTICIPANT|not a member|participant/i, "এই ব্যক্তি চ্যানেলে নেই।"],
  [/chat not found/i, "চ্যানেল পাওয়া যায়নি। বট কি সেখানে আছে?"],
];
const err = d => (MAP.find(([r]) => r.test(d || "")) || [0, "ব্যর্থ: " + (d || "অজানা সমস্যা")])[1];
const nm = u => !u ? "?" : ([u.first_name, u.last_name].filter(Boolean).join(" ") || (u.username && "@" + u.username) || String(u.id));
const STATUS = { creator: "মালিক", administrator: "অ্যাডমিন", member: "সদস্য", left: "চ্যানেলে নেই", kicked: "ব্যান করা", restricted: "সীমাবদ্ধ" };
const NORIGHTS = { is_anonymous: false, can_manage_chat: false, can_post_messages: false, can_edit_messages: false, can_delete_messages: false, can_invite_users: false, can_restrict_members: false, can_promote_members: false, can_change_info: false, can_pin_messages: false, can_manage_video_chats: false };
const ACTS = { "/ban": "ban", "/unban": "unban", "/kick": "kick", "/promote": "promote", "/demote": "demote", "/unadmin": "demote", "/removeadmin": "demote", "/info": "info" };
const LABEL = { ban: "ব্যান", unban: "আনব্যান", kick: "কিক", promote: "admin বানাও", demote: "admin সরাও", info: "তথ্য" };
export const HELP = `চ্যানেল ম্যানেজার বট

চ্যানেল: /setchannel @username  বা চ্যানেলের পোস্ট ফরোয়ার্ড
/channels: চ্যানেল বদলাও
/admins: admin তালিকা

ব্যবহারকারী: ID, @username, t.me লিংক, ফরোয়ার্ড মেসেজ বা বোতাম থেকে বাছাই (একসাথে অনেকজনও দেওয়া যায়):
/ban @name 123456 @other
/unban  /kick
/demote (admin সরাও)  /promote (admin বানাও)
/info  /banned

শুধু /ban লিখলে "ব্যবহারকারী বেছে নাও" বোতাম আসবে। কোনো ব্যক্তির মেসেজ সরাসরি ফরোয়ার্ড করলে বোতাম আসবে।`;

export async function handleMod(u, m, tg, claim) {
  m.channels = m.channels || []; m.log = m.log || [];
  const say = (chat, text, extra) => tg("sendMessage", { chat_id: chat, text, ...extra });
  const kb = rows => ({ reply_markup: { inline_keyboard: rows } });
  const bt = (t, d) => ({ text: t, callback_data: d });
  const active = () => m.channels.find(c => c.id === m.active);
  m.known = m.known || {}; m.names = m.names || {};
  const seen = x => { if (!x || x.is_bot || !x.id) return; m.known[x.id] = nm(x); if (x.username) m.names[x.username.toLowerCase()] = x.id; const ks = Object.keys(m.known); if (ks.length > 3000) for (const k of ks.slice(0, ks.length - 3000)) delete m.known[k]; const ns = Object.keys(m.names); if (ns.length > 3000) for (const k of ns.slice(0, ns.length - 3000)) delete m.names[k]; };
  const resolve = async raw => {
    const tok = raw.trim().replace(/^https?:\/\/t\.me\//i, "").replace(/^tg:\/\/user\?id=/i, "").replace(/[,;]+$/, ""); if (!tok) return null;
    if (/^\d+$/.test(tok)) return { id: Number(tok), name: m.known[tok] || "" };
    const un = tok.replace(/^@/, "").toLowerCase();
    if (/^[a-z0-9_]{4,32}$/.test(un)) {
      if (m.names[un]) return { id: m.names[un], name: m.known[m.names[un]] || "@" + un };
      const r = await tg("getChat", { chat_id: "@" + un }); if (r.ok && r.result?.type === "private") { seen(r.result); return { id: r.result.id, name: nm(r.result) }; }
    }
    return null;
  };
  const botId = async () => { if (!m.botId) { const r = await tg("getMe"); m.botId = r.result?.id; } return m.botId; };
  const addChannel = async (c, chat) => {
    const old = m.channels.find(x => x.id === c.id), rec = { id: c.id, title: c.title || c.username || String(c.id), username: c.username || "", type: c.type };
    if (old) Object.assign(old, rec); else m.channels.push(rec); m.active = c.id;
    const mem = await tg("getChatMember", { chat_id: c.id, user_id: await botId() });
    const st = mem.result?.status;
    if (st === "administrator") { const r = mem.result; return say(chat, `✅ চ্যানেল সেট হয়েছে: ${rec.title}\nবট admin আছে।\nban অধিকার: ${r.can_restrict_members ? "আছে" : "নেই"}\nadmin বানানোর অধিকার: ${r.can_promote_members ? "আছে" : "নেই"}\n\nএখন /ban, /demote ইত্যাদি চালাতে পারো।`); }
    return say(chat, `চ্যানেল সেভ হয়েছে: ${rec.title}\n⚠️ কিন্তু বট এখনও ওই চ্যানেলের admin নয় (অবস্থা: ${st || "অজানা"})।\nচ্যানেলে বটকে admin বানাও (Add Subscribers/Ban আর Add New Admins অধিকারসহ), তারপর আবার চেক করো:`, kb([[bt("🔄 আবার চেক করো", "r:" + c.id)]]));
  };

  if (u.chat_member) { seen(u.chat_member.new_chat_member?.user); seen(u.chat_member.from); return; }
  if (u.chat_join_request) { seen(u.chat_join_request.from); return; }
  if (u.my_chat_member) {
    const c = u.my_chat_member.chat, n = u.my_chat_member.new_chat_member;
    if (m.owner && c.type !== "private" && n?.status === "administrator" && u.my_chat_member.from?.id === m.owner) await addChannel(c, m.owner);
    else if (m.owner && c.type !== "private" && n?.status === "administrator") await say(m.owner, `ℹ️ বটকে "${c.title}" চ্যানেলে admin বানানো হয়েছে (তুমি করোনি)। ব্যবহার করতে চাইলে: /setchannel ${c.username ? "@" + c.username : c.id}`);
    return;
  }
  const cq = u.callback_query, msg = u.message, from = (cq || msg)?.from, chat = cq ? cq.message.chat.id : msg?.chat?.id;
  if (!from || !chat) return;
  seen(from); if (msg) { const fo = msg.forward_origin; seen(fo?.sender_user); seen(msg.forward_from); (msg.entities || []).forEach(e => e.type === "text_mention" && seen(e.user)); }
  if (cq) await tg("answerCallbackQuery", { callback_query_id: cq.id });
  const text = (msg?.text || "").trim(), parts = text.split(/\s+/), cmd = (parts[0] || "").toLowerCase().replace(/@\w+$/, ""), arg = parts.slice(1).join(" ").trim();
  if (cmd === "/claim") {
    if (claim && arg === claim) { m.owner = from.id; m.pending = null; return say(chat, "✅ তুমি এখন এই বটের মালিক। /help লিখে দেখো।"); }
    return say(chat, "কোড ঠিক নয়।");
  }
  if (!m.owner || m.owner !== from.id) { if (cmd === "/start") await say(chat, m.owner ? "এটা একটা ব্যক্তিগত বট।" : "বটটা এখনও কারও নামে নেই। অ্যাডমিন পেজ থেকে কোড নিয়ে পাঠাও:\n/claim কোড"); return; }

  const exec = async (act, uid, name) => {
    const ch = active(); if (!ch) return NOCH;
    const cid = ch.id; let r, out;
    if (act === "info") {
      r = await tg("getChatMember", { chat_id: cid, user_id: uid }); if (!r.ok) return "❌ " + err(r.description);
      seen(r.result.user); return `${nm(r.result.user)} (${uid})\nচ্যানেল: ${ch.title}\nঅবস্থা: ${STATUS[r.result.status] || r.result.status}`;
    }
    if (act === "ban") r = await tg("banChatMember", { chat_id: cid, user_id: uid });
    else if (act === "unban") r = await tg("unbanChatMember", { chat_id: cid, user_id: uid, only_if_banned: true });
    else if (act === "kick") { r = await tg("banChatMember", { chat_id: cid, user_id: uid }); if (r.ok) await tg("unbanChatMember", { chat_id: cid, user_id: uid, only_if_banned: true }); }
    else if (act === "demote") r = await tg("promoteChatMember", { chat_id: cid, user_id: uid, ...NORIGHTS });
    else if (act === "promote") r = await tg("promoteChatMember", { chat_id: cid, user_id: uid, ...NORIGHTS, can_manage_chat: true, can_post_messages: true, can_edit_messages: true, can_delete_messages: true, can_invite_users: true });
    if (!r?.ok) return "❌ " + (m.known[uid] || uid) + ": " + err(r?.description);
    out = { ban: "🚫 ব্যান করা হয়েছে", unban: "✅ আনব্যান করা হয়েছে", kick: "👢 কিক করা হয়েছে (আবার জয়েন করতে পারবে)", demote: "⬇️ admin অধিকার সরানো হয়েছে", promote: "⬆️ admin বানানো হয়েছে" }[act];
    m.log.push({ t: Date.now(), act, uid, name: name || "", ch: ch.title }); if (m.log.length > 300) m.log = m.log.slice(-300);
    return `${out}\nব্যক্তি: ${name || m.known[uid] || ""} (${uid})\nচ্যানেল: ${ch.title}`;
  };
  const run = async (act, uid, name) => say(chat, await exec(act, uid, name));
  const runMany = async (act, targets, missing) => {
    const lines = []; for (const t of targets) lines.push((await exec(act, t.id, t.name)).split("\n")[0] + " — " + (t.name || m.known[t.id] || t.id));
    if (missing.length) lines.push("❓ চিনতে পারিনি: " + missing.join(", "));
    return say(chat, lines.join("\n"), missing.length ? picker(act) : undefined);
  };
  const picker = act => ({ reply_markup: { keyboard: [[{ text: "👤 ব্যবহারকারী বেছে নাও", request_users: { request_id: 1, user_is_bot: false, max_quantity: 10 } }]], resize_keyboard: true, one_time_keyboard: true } });
  const choose = (uid, name) => say(chat, `${name || "ব্যবহারকারী"} (${uid})\nচ্যানেল: ${active()?.title || "—"}\nকী করবে?`, kb([[bt("🚫 ব্যান", `x:ban:${uid}`), bt("👢 কিক", `x:kick:${uid}`), bt("✅ আনব্যান", `x:unban:${uid}`)], [bt("⬇️ admin সরাও", `x:demote:${uid}`), bt("⬆️ admin বানাও", `x:promote:${uid}`), bt("ℹ️ তথ্য", `x:info:${uid}`)]]));

  if (cq) {
    const [k, a, b2] = cq.data.split(":");
    if (k === "x") return run(a, Number(b2));
    if (k === "c") { m.active = Number(a); return say(chat, `✅ এখন সক্রিয় চ্যানেল: ${active()?.title || ""}`); }
    if (k === "r") { const r = await tg("getChat", { chat_id: Number(a) }); return r.ok ? addChannel(r.result, chat) : say(chat, "❌ " + err(r.description)); }
    return;
  }
  const shared = msg.users_shared?.users?.map(x => ({ id: x.user_id, name: m.known[x.user_id] || "" })) || (msg.user_shared ? [{ id: msg.user_shared.user_id, name: "" }] : null) || (msg.contact?.user_id ? [{ id: msg.contact.user_id, name: [msg.contact.first_name, msg.contact.last_name].filter(Boolean).join(" ") }] : null);
  if (shared?.length) {
    const p = m.pending; m.pending = null;
    if (p && Date.now() - p.t < 3e5) return runMany(p.act, shared, []);
    if (shared.length === 1) return choose(shared[0].id, shared[0].name);
    return say(chat, "কী করবে? আগে কমান্ড দাও, যেমন /ban, তারপর আবার বেছে নাও।");
  }
  const o = msg.forward_origin, fch = o?.type === "channel" ? o.chat : (msg.forward_from_chat?.type === "channel" ? msg.forward_from_chat : null);
  if (fch) return addChannel(fch, chat);
  const fu = o?.type === "user" ? o.sender_user : msg.forward_from;
  if (fu || o?.type === "hidden_user" || msg.forward_sender_name) {
    if (!fu) return say(chat, "এই ব্যক্তি প্রাইভেসির কারণে নিজের ID লুকিয়েছে, ফরোয়ার্ড থেকে ID পাওয়া যাবে না। ID জানা থাকলে সেটা লেখো।");
    const p = m.pending; m.pending = null;
    if (p && Date.now() - p.t < 3e5) return run(p.act, fu.id, nm(fu));
    return choose(fu.id, nm(fu));
  }
  if (cmd === "/start" || cmd === "/help") return say(chat, HELP);
  if (cmd === "/setchannel") {
    if (!arg) return say(chat, "লেখো: /setchannel @username\nঅথবা চ্যানেলের একটা পোস্ট ফরোয়ার্ড করো।");
    const r = await tg("getChat", { chat_id: /^-?\d+$/.test(arg) ? Number(arg) : (arg.startsWith("@") ? arg : "@" + arg.replace(/^.*t\.me\//, "")) });
    return r.ok ? addChannel(r.result, chat) : say(chat, "❌ " + err(r.description));
  }
  if (cmd === "/channels" || cmd === "/channel") return m.channels.length ? say(chat, "চ্যানেল বেছে নাও (সক্রিয়: " + (active()?.title || "—") + "):", kb(m.channels.map(c => [bt((c.id === m.active ? "✅ " : "") + c.title, "c:" + c.id)]))) : say(chat, NOCH);
  if (cmd === "/admins") {
    const ch = active(); if (!ch) return say(chat, NOCH);
    const r = await tg("getChatAdministrators", { chat_id: ch.id }); if (!r.ok) return say(chat, "❌ " + err(r.description));
    const ad = r.result.filter(a => !a.user.is_bot || a.user.id !== m.botId);
    return say(chat, `${ch.title} এর admin:\n` + ad.map(a => `${a.status === "creator" ? "👑" : (a.can_be_edited ? "🔓" : "🔒")} ${nm(a.user)} (${a.user.id})`).join("\n") + "\n\n🔓 = বট সরাতে পারবে, 🔒 = পারবে না", kb(ad.filter(a => a.can_be_edited && a.status !== "creator").slice(0, 10).map(a => [bt("⬇️ " + nm(a.user), "x:demote:" + a.user.id)])));
  }
  if (cmd === "/banned") { const l = m.log.filter(x => x.act === "ban").slice(-15).reverse(); return say(chat, l.length ? "সাম্প্রতিক ব্যান:\n" + l.map(x => `${x.name || "?"} (${x.uid}) · ${x.ch} · ${new Date(x.t).toLocaleDateString("bn-BD")}`).join("\n") : "কোনো ব্যান লগ নেই।"); }
  const targetsFrom = async str => {
    const ok = [], miss = [];
    for (const e of (msg.entities || [])) if (e.type === "text_mention" && e.user) ok.push({ id: e.user.id, name: nm(e.user) });
    for (const tk of str.split(/[\s,;]+/).filter(Boolean)) { if (tk.startsWith("/")) continue; const r = await resolve(tk); if (r) { if (!ok.some(x => x.id === r.id)) ok.push(r); } else miss.push(tk); }
    return [ok, miss];
  };
  if (ACTS[cmd]) {
    const act = ACTS[cmd];
    if (arg) { const [ok, miss] = await targetsFrom(arg); if (ok.length || miss.length) { if (!ok.length) m.pending = { act, t: Date.now() }; return runMany(act, ok, miss); } }
    m.pending = { act, t: Date.now() };
    return say(chat, `${LABEL[act]}: নিচের বোতাম চেপে ব্যবহারকারী বেছে নাও, অথবা ID / @username লেখো, অথবা তার একটা মেসেজ ফরোয়ার্ড করো। (৫ মিনিট)`, picker(act));
  }
  if (text && !text.startsWith("/")) {
    const p = m.pending, fresh = p && Date.now() - p.t < 3e5;
    if (fresh || /^(@\w{4,}|\d{5,}|https?:\/\/t\.me\/\w+)$/i.test(text)) {
      const [ok, miss] = await targetsFrom(text); if (fresh) m.pending = ok.length ? null : p;
      if (fresh && (ok.length || miss.length)) return runMany(p.act, ok, miss);
      if (ok.length === 1) return choose(ok[0].id, ok[0].name);
      if (miss.length) return say(chat, "❓ চিনতে পারিনি: " + miss.join(", ") + "\nআগে কমান্ড দিয়ে বোতাম থেকে বাছাই করো, যেমন /ban", picker("ban"));
    }
  }
  return say(chat, HELP);
}
