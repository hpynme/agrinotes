import { load, save, rid } from "../../../lib/hf";
export const maxDuration = 60;
const TG = `https://api.telegram.org/bot${process.env.TG_TOKEN}`;
const call = (m, b) => fetch(`${TG}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json());
const nat = a => [...a].sort((x, y) => x.name.localeCompare(y.name, "bn", { numeric: true }));
const kb = rows => ({ inline_keyboard: rows });
const btn = (t, d) => ({ text: t, callback_data: d });
const home = [[btn("📚 বই সমূহ", "b")], [btn("➕ নতুন বই", "nb")]];

async function view(d, chat, data, mid) {
  const [a, id] = data.split(":");
  const site = process.env.SITE_URL || "";
  let text, rows;
  if (a === "b") {
    text = "📚 বই সমূহ"; rows = nat(d.books).map(b => [btn(b.name, "bk:" + b.id)]); rows.push([btn("➕ নতুন বই", "nb")], [btn("🏠 হোম", "h")]);
  } else if (a === "bk") {
    const b = d.books.find(x => x.id === id); if (!b) return send(chat, "নেই", kb(home), mid);
    text = "📖 " + b.name; rows = nat(d.units.filter(u => u.bookId === id)).map(u => [btn("📂 " + u.name, "un:" + u.id)]);
    rows.push([btn("➕ নতুন Unit", "nu:" + id)], [btn("🗑 বই ডিলিট", "xb:" + id)], [btn("⬅️ বই", "b")]);
  } else if (a === "un") {
    const u = d.units.find(x => x.id === id); if (!u) return send(chat, "নেই", kb(home), mid);
    text = "📂 " + u.name; rows = nat(d.chapters.filter(c => c.unitId === id)).map(c => [btn("📄 " + c.name, "ch:" + c.id)]);
    rows.push([btn("➕ নতুন Chapter", "nc:" + id)], [btn("🗑 Unit ডিলিট", "xu:" + id)], [btn("⬅️ ফিরে", "bk:" + u.bookId)]);
  } else if (a === "ch") {
    const c = d.chapters.find(x => x.id === id); if (!c) return send(chat, "নেই", kb(home), mid);
    const n = d.images.filter(i => i.chapterId === id).length, on = d.state.active === id;
    text = `📄 ${c.name}\n🖼 ${n}টি ছবি${on ? "\n✅ Active: এখন ছবি পাঠালে এখানেই যাবে" : ""}`;
    rows = [[btn(on ? "✅ Active" : "📤 ছবি আপলোডের জন্য Active করো", "ac:" + id)]];
    if (site) rows.push([{ text: "🌐 ওয়েবসাইটে দেখো", url: `${site}/#/c/${id}` }]);
    rows.push([btn("🗑 শেষ ছবি ডিলিট", "xi:" + id), btn("🗑 Chapter ডিলিট", "xc:" + id)], [btn("⬅️ ফিরে", "un:" + c.unitId)]);
  } else { text = "🌾 AgriNotes"; rows = home; }
  return send(chat, text, kb(rows), mid);
}
const send = (chat, text, markup, mid) => { const b = { chat_id: chat, text }; if (markup) b.reply_markup = markup; if (mid) b.message_id = mid; return call(mid ? "editMessageText" : "sendMessage", b); };

export async function POST(req) {
  const u = await req.json();
  if (u.callback_query) await call("answerCallbackQuery", { callback_query_id: u.callback_query.id });
  else if (u.message) await call("sendChatAction", { chat_id: u.message.chat.id, action: (u.message.photo || u.message.document) ? "upload_photo" : "typing" });
  await handle(u);
  return Response.json({ ok: true });
}

async function handle(u) {
  try {
    const d = await load(); d.state = d.state || {};
    const owner = process.env.OWNER_ID;
    const from = u.message?.from?.id || u.callback_query?.from?.id;
    if (owner && String(from) !== owner) return;
    if (u.callback_query) {
      const q = u.callback_query, chat = q.message.chat.id, mid = q.message.message_id, data = q.data;
      const [a, id] = data.split(":");
      const ask = (txt, tag, ph) => call("sendMessage", { chat_id: chat, text: txt + "\n(একসাথে অনেকগুলো দিতে চাইলে প্রতি লাইনে একটা করে লেখো)\n\n🔖 " + tag, reply_markup: { force_reply: true, input_field_placeholder: ph } });
      if (a === "nb") return ask("📖 বইয়ের নাম লেখো:", "nb:", "বইয়ের নাম");
      if (a === "nu") return ask("📂 Unit এর নাম লেখো:", "nu:" + id, "যেমন: 1 - Unit নাম");
      if (a === "nc") return ask("📄 Chapter এর নাম লেখো:", "nc:" + id, "যেমন: 1 - অধ্যায় নাম");
      if (a === "ac") { d.state.active = id; await save(d); return view(d, chat, "ch:" + id, mid); }
      if (a === "xb" || a === "xu" || a === "xc") {
        const lab = { xb: "বই", xu: "Unit", xc: "Chapter" }[a];
        return send(chat, `সত্যিই এই ${lab} ডিলিট করবে? ভেতরের সব মুছে যাবে।`, kb([[btn("✅ হ্যাঁ", "y" + a + ":" + id), btn("❌ না", "h")]]), mid);
      }
      if (a.startsWith("yx")) {
        let cids = [];
        if (a === "yxb") { const us = d.units.filter(x => x.bookId === id).map(x => x.id); cids = d.chapters.filter(c => us.includes(c.unitId)).map(c => c.id); d.units = d.units.filter(x => x.bookId !== id); d.books = d.books.filter(x => x.id !== id); }
        if (a === "yxu") { cids = nat(d.chapters.filter(c => c.unitId === id)).map(c => c.id); d.units = d.units.filter(x => x.id !== id); }
        if (a === "yxc") cids = [id];
        const gone = d.images.filter(i => cids.includes(i.chapterId)).map(i => i.path);
        d.images = d.images.filter(i => !cids.includes(i.chapterId)); d.chapters = d.chapters.filter(c => !cids.includes(c.id));
        if (cids.includes(d.state.active)) d.state.active = null;
        await save(d, [], gone); return view(d, chat, "h", mid);
      }
      if (a === "xi") {
        const imgs = d.images.filter(i => i.chapterId === id), last = imgs[imgs.length - 1];
        if (last) { d.images = d.images.filter(i => i.id !== last.id); await save(d, [], [last.path]); }
        return view(d, chat, "ch:" + id, mid);
      }
      return view(d, chat, data, mid);
    }
    const m = u.message; if (!m) return;
    const chat = m.chat.id;
    if (m.photo || m.document?.mime_type?.startsWith("image/")) {
      const cid = d.state.active, ch = d.chapters.find(c => c.id === cid);
      if (!ch) { await send(chat, "আগে একটা Chapter Active করো 👇", kb(home)); return; }
      const fid = m.photo ? m.photo[m.photo.length - 1].file_id : m.document.file_id;
      const f = await call("getFile", { file_id: fid });
      const buf = Buffer.from(await (await fetch(`https://api.telegram.org/file/bot${process.env.TG_TOKEN}/${f.result.file_path}`)).arrayBuffer());
      const id = rid(), path = `images/${cid}/${id}.jpg`;
      d.images.push({ id, chapterId: cid, path, caption: m.caption || "", at: Date.now() });
      await save(d, [{ path, b64: buf.toString("base64") }]);
      const n = d.images.filter(i => i.chapterId === cid).length;
      await call("sendMessage", { chat_id: chat, text: `✅ আপলোড হয়েছে → ${ch.name} (${n}টি)`, reply_markup: kb([[btn("📄 Chapter", "ch:" + cid)]]) });
      return;
    }
    const txt = (m.text || "").trim();
    const tag = (m.reply_to_message?.text || "").match(/🔖 (nb|nu|nc):(\w*)/);
    if (tag && txt && !txt.startsWith("/")) {
      const [, t, pid] = tag;
      const names = txt.split("\n").map(x => x.trim()).filter(Boolean);
      for (const name of names) {
        const id = rid();
        if (t === "nb") d.books.push({ id, name });
        if (t === "nu") d.units.push({ id, bookId: pid, name });
        if (t === "nc") d.chapters.push({ id, unitId: pid, name });
      }
      await save(d);
      await call("sendMessage", { chat_id: chat, text: `✅ ${names.length}টি যোগ হয়েছে` });
      return view(d, chat, t === "nb" ? "b" : t === "nu" ? "bk:" + pid : "un:" + pid);
    }
    await view(d, chat, "h");
  } catch (e) { const c = u.message?.chat?.id || u.callback_query?.message?.chat?.id; if (c) await call("sendMessage", { chat_id: c, text: "⚠️ " + String(e.message).slice(0, 300) }); }
  return;
}
