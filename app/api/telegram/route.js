import { load, save, listImages, rid } from "../../../lib/hf";
import { hook } from "../../../lib/auth";
import { AsyncLocalStorage } from "async_hooks";
const als = new AsyncLocalStorage(), tk = () => als.getStore()?.token;
export const maxDuration = 60;
const call = (m, b) => fetch(`https://api.telegram.org/bot${tk()}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json()).catch(() => ({}));
const nk = s => { const m = s.replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).match(/^\s*(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : Infinity; };
const cmp = (x, y) => (nk(x.name) - nk(y.name)) || x.name.localeCompare(y.name, "bn", { numeric: true });
const nat = a => [...a].sort(cmp);
const kb = rows => ({ inline_keyboard: rows });
const btn = (t, d) => ({ text: t, callback_data: d });
const act = d => { const a = d.state.active; return typeof a === "string" ? { c: a, s: null } : (a || {}); };
const path = d => { const A = act(d), c = d.chapters.find(x => x.id === A.c); if (!c) return ""; const b = d.books.find(x => x.id === c.bookId), s = A.s && d.sections.find(x => x.id === A.s); return `${b ? b.name + " › " : ""}${c.name}${s ? " › " + s.name : ""}`; };
const homeRows = d => { const r = [[btn("📚 বই সমূহ", "b")], [btn("➕ নতুন বই", "nb")]]; if (path(d)) r.unshift([btn("📌 Active: " + path(d), "av")]); return r; };
const send = (chat, text, markup, mid) => { const b = { chat_id: chat, text }; if (markup) b.reply_markup = markup; if (mid) b.message_id = mid; return call(mid ? "editMessageText" : "sendMessage", b); };

async function view(d, chat, data, mid) {
  const [a, id] = data.split(":"), site = process.env.SITE_URL || "";
  let text, rows;
  if (a === "b") {
    text = "📚 বই সমূহ"; rows = nat(d.books).map(b => [btn(b.name, "bk:" + b.id)]); rows.push([btn("➕ নতুন বই", "nb")], [btn("🏠 হোম", "h")]);
  } else if (a === "bk") {
    const b = d.books.find(x => x.id === id); if (!b) return send(chat, "নেই", kb(homeRows(d)), mid);
    text = "📖 " + b.name; rows = nat(d.chapters.filter(c => c.bookId === id)).map(c => [btn("📄 " + c.name, "ch:" + c.id)]);
    rows.push([btn("➕ নতুন অধ্যায়", "nc:" + id)], [btn("✏️ নাম বদলাও", "rb:" + id), btn("🗑 বই ডিলিট", "xb:" + id)], [btn("⬅️ বই", "b")]);
  } else if (a === "ch") {
    const c = d.chapters.find(x => x.id === id); if (!c) return send(chat, "নেই", kb(homeRows(d)), mid);
    const imgs = (await listImages()).filter(i => i.chapterId === id), A = act(d);
    const secs = nat(d.sections.filter(s => s.chapterId === id));
    text = `📄 ${c.name}\n🖼 মোট ${imgs.length}টি ছবি`;
    if (A.c === id) { const s = secs.find(x => x.id === A.s); text += s ? `\n📤 এখন ছবি পাঠাও, বিভাগ «${s.name}»-তে জমা হবে` : "\n📤 এখন ছবি পাঠাও, এই অধ্যায়েই জমা হবে"; }
    rows = secs.map(s => [btn("🔖 " + s.name, "sc:" + s.id)]);
    rows.push([btn("➕ নতুন বিভাগ (ঐচ্ছিক)", "ns:" + id)]);
    if (site) rows.push([{ text: "🌐 ওয়েবসাইটে দেখো", url: `${site}/#/c/${id}` }]);
    rows.push([btn("✏️ নাম বদলাও", "rc:" + id), btn("🗑 শেষ ছবি", "xi:" + id)], [btn("🗑 অধ্যায় ডিলিট", "xc:" + id)], [btn("⬅️ ফিরে", "bk:" + c.bookId)]);
  } else if (a === "sc") {
    const s = d.sections.find(x => x.id === id); if (!s) return send(chat, "নেই", kb(homeRows(d)), mid);
    const c = d.chapters.find(x => x.id === s.chapterId) || {}, n = (await listImages()).filter(i => i.sectionId === id).length, on = act(d).s === id;
    text = `🔖 ${s.name}\n📄 ${c.name}\n🖼 ${n}টি ছবি${on ? "\n📤 এখন ছবি পাঠাও, এই বিভাগে জমা হবে" : ""}`;
    rows = [[btn("✏️ নাম বদলাও", "rs:" + id), btn("🗑 শেষ ছবি", "xi:" + s.chapterId + ":" + id)], [btn("🗑 বিভাগ ডিলিট", "xs:" + id)], [btn("⬅️ ফিরে", "ch:" + s.chapterId)]];
  } else if (a === "av") {
    const A = act(d), c = d.chapters.find(x => x.id === A.c);
    if (!c) { text = "📌 কোনো Active নেই। বই খুলে অধ্যায় বেছে নাও।"; rows = homeRows(d); }
    else {
      text = `📌 Active: ${path(d)}\nএখন ছবি পাঠালে এখানেই জমা হবে।\nবদলাতে নিচে চাপো:`;
      rows = [[btn(!A.s ? "✅ শুধু অধ্যায় (বিভাগ ছাড়া)" : "⬜ বিভাগ ছাড়া, শুধু অধ্যায়", "ac:" + c.id)]];
      nat(d.sections.filter(x => x.chapterId === c.id)).forEach(x => rows.push([btn((A.s === x.id ? "✅ " : "🔖 ") + x.name, "sc:" + x.id)]));
      rows.push([btn("📄 অধ্যায় খোলো", "ch:" + c.id), btn("🔄 অন্য অধ্যায়", "b")], [btn("🏠 হোম", "h")]);
    }
  } else { text = "🌾 AgriNotes" + (path(d) ? "\n📌 " + path(d) : ""); rows = homeRows(d); }
  return send(chat, text, kb(rows), mid);
}

export async function POST(req) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== hook()) return new Response("no", { status: 401 });
  const bid = new URL(req.url).searchParams.get("b") || "main";
  const u = await req.json(), d = await load(); d.state = d.state || {};
  const token = bid === "main" ? (d.cfg?.tgToken || process.env.TG_TOKEN) : d.cfg?.bots?.find(b => b.id === bid)?.token;
  if (!token) return new Response("no bot", { status: 404 });
  return als.run({ token }, async () => {
    if (u.callback_query) await call("answerCallbackQuery", { callback_query_id: u.callback_query.id });
    else if (u.message) await call("sendChatAction", { chat_id: u.message.chat.id, action: (u.message.photo || u.message.document) ? "upload_photo" : "typing" });
    await handle(u, d);
    return Response.json({ ok: true });
  });
}

async function handle(u, d) {
  try {
    const owner = process.env.OWNER_ID, from = u.message?.from?.id || u.callback_query?.from?.id;
    if (owner && String(from) !== owner) return;
    if (u.callback_query) {
      const q = u.callback_query, chat = q.message.chat.id, mid = q.message.message_id, [a, id, id2] = q.data.split(":");
      const ask = (txt, tag, ph, multi = true) => call("sendMessage", { chat_id: chat, text: txt + (multi ? "\n(একসাথে অনেকগুলো দিতে চাইলে প্রতি লাইনে একটা করে লেখো)" : "") + "\n\n🔖 " + tag, reply_markup: { force_reply: true, input_field_placeholder: ph } });
      if (a === "nb") return ask("📖 বইয়ের নাম লেখো:", "nb:", "বইয়ের নাম");
      if (a === "nc") return ask("📄 অধ্যায়ের নাম লেখো:", "nc:" + id, "যেমন: 1 - অধ্যায় নাম");
      if (a === "ns") return ask("🔖 বিভাগের নাম লেখো:", "ns:" + id, "বিভাগের নাম");
      if (a === "rb" || a === "rc" || a === "rs") return ask("✏️ নতুন নাম লেখো:", a + ":" + id, "নতুন নাম", false);
      if (a === "ac") { d.state.active = { c: id, s: null }; await save(d); return view(d, chat, "av", mid); }
      if (a === "as") { const s = d.sections.find(x => x.id === id); if (s) { d.state.active = { c: s.chapterId, s: id }; await save(d); } return view(d, chat, "sc:" + id, mid); }
      if (a === "xb" || a === "xc" || a === "xs") {
        const lab = { xb: "বই", xc: "অধ্যায়", xs: "বিভাগ" }[a];
        return send(chat, `সত্যিই এই ${lab} ডিলিট করবে? ভেতরের সব ছবি মুছে যাবে।`, kb([[btn("✅ হ্যাঁ", "y" + a + ":" + id), btn("❌ না", "h")]]), mid);
      }
      if (a.startsWith("yx")) {
        const imgs = await listImages(); let back = "b", cids = [], sids = [];
        if (a === "yxb") { cids = d.chapters.filter(c => c.bookId === id).map(c => c.id); d.books = d.books.filter(x => x.id !== id); }
        if (a === "yxc") { const c = d.chapters.find(x => x.id === id); back = "bk:" + (c?.bookId || ""); cids = [id]; }
        if (a === "yxs") { const s = d.sections.find(x => x.id === id); back = "ch:" + (s?.chapterId || ""); sids = [id]; }
        sids = [...sids, ...d.sections.filter(s => cids.includes(s.chapterId)).map(s => s.id)];
        const gone = imgs.filter(i => cids.includes(i.chapterId) && (a !== "yxs") || (a === "yxs" && i.sectionId === id)).map(i => i.path);
        d.sections = d.sections.filter(s => !sids.includes(s.id)); d.chapters = d.chapters.filter(c => !cids.includes(c.id));
        const A = act(d); if (cids.includes(A.c)) d.state.active = null; else if (sids.includes(A.s)) d.state.active = { c: A.c, s: null };
        await save(d, [], gone); return view(d, chat, back.endsWith(":") ? "b" : back, mid);
      }
      if (a === "xi") {
        const list = (await listImages()).filter(i => i.chapterId === id && i.sectionId === (id2 || null)), last = list[list.length - 1];
        if (last) await save(null, [], [last.path]);
        return view(d, chat, id2 ? "sc:" + id2 : "ch:" + id, mid);
      }
      if (a === "ch" && d.chapters.some(c => c.id === id)) { const A = act(d); if (A.c !== id || A.s) { d.state.active = { c: id, s: null }; await save(d); } }
      if (a === "sc") { const s = d.sections.find(x => x.id === id); if (s && act(d).s !== id) { d.state.active = { c: s.chapterId, s: id }; await save(d); } }
      return view(d, chat, q.data, mid);
    }
    const m = u.message; if (!m) return;
    const chat = m.chat.id;
    if (m.photo || m.document?.mime_type?.startsWith("image/")) {
      const A = act(d), ch = d.chapters.find(c => c.id === A.c);
      if (!ch) { await send(chat, "আগে বই → অধ্যায় খুলে নাও, তারপর ছবি পাঠাও 👇", kb(homeRows(d))); return; }
      const sec = A.s && d.sections.find(x => x.id === A.s && x.chapterId === ch.id);
      const fid = m.photo ? m.photo[m.photo.length - 1].file_id : m.document.file_id;
      const f = await call("getFile", { file_id: fid });
      const buf = Buffer.from(await (await fetch(`https://api.telegram.org/file/bot${tk()}/${f.result.file_path}`)).arrayBuffer());
      const fp = `images/${ch.id}/${sec ? sec.id : "_"}/${String(m.message_id).padStart(10, "0")}-${rid()}.jpg`;
      await save(null, [{ path: fp, b64: buf.toString("base64") }]);
      await call("setMessageReaction", { chat_id: chat, message_id: m.message_id, reaction: [{ type: "emoji", emoji: "👍" }] });
      if (m.media_group_id) await new Promise(r => setTimeout(r, 2500));
      const list = (await listImages()).filter(i => i.chapterId === ch.id && i.sectionId === (sec ? sec.id : null));
      if (list.length && list[list.length - 1].id === fp.split("/")[3]) await call("sendMessage", { chat_id: chat, text: `✅ ছবি জমা হয়েছে (এখন মোট ${list.length}টি)\n📌 ${path(d)}`, reply_markup: kb([[btn("📌 Active দেখো", "av")]]) });
      return;
    }
    const txt = (m.text || "").trim(), tag = (m.reply_to_message?.text || "").match(/🔖 (nb|nc|ns|rb|rc|rs):(\w*)/);
    if (tag && txt && !txt.startsWith("/")) {
      const [, t, pid] = tag, names = txt.split("\n").map(x => x.trim()).filter(Boolean);
      if (t[0] === "r") {
        const list = { rb: d.books, rc: d.chapters, rs: d.sections }[t], it = list.find(x => x.id === pid);
        if (it) { it.name = names[0]; await save(d); }
        return view(d, chat, { rb: "bk:", rc: "ch:", rs: "sc:" }[t] + pid);
      }
      let first = null;
      for (const name of names) {
        const id = rid(); first = first || id;
        if (t === "nb") d.books.push({ id, name });
        if (t === "nc") d.chapters.push({ id, bookId: pid, name });
        if (t === "ns") d.sections.push({ id, chapterId: pid, name });
      }
      if (t === "nc") d.state.active = { c: first, s: null };
      if (t === "ns") d.state.active = { c: pid, s: first };
      await save(d);
      await call("sendMessage", { chat_id: chat, text: `✅ ${names.length}টি যোগ হয়েছে` + (t !== "nb" ? `\n📌 Active: ${path(d)}\nএখন ছবি পাঠাও।` : "") });
      if (t === "nb") return view(d, chat, "bk:" + first);
      return view(d, chat, names.length > 1 ? (t === "nc" ? "bk:" + pid : "ch:" + pid) : (t === "nc" ? "ch:" + first : "sc:" + first));
    }
    if (txt.startsWith("/active")) { await view(d, chat, "av"); return; }
    await view(d, chat, "h");
  } catch (e) { const c = u.message?.chat?.id || u.callback_query?.message?.chat?.id; if (c) await call("sendMessage", { chat_id: c, text: "⚠️ " + String(e.message).slice(0, 300) }); }
}
