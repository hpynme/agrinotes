const btn = (t, d) => ({ text: t, callback_data: d });
const kb = rows => ({ reply_markup: { inline_keyboard: rows } });
const NOLOGIN = "আগে অ্যাডমিন পেজে (/ahad → ব্রডকাস্ট) Telegram অ্যাকাউন্ট লগইন করো।";
const PER = 8;

export async function handleBc(u, cfg, io) {
  const { tg } = io; cfg.posts = cfg.posts || []; cfg.targets = cfg.targets || []; cfg.st = cfg.st || {};
  const cq = u.callback_query, msg = u.message, from = (cq || msg)?.from, chat = cq ? cq.message.chat.id : msg?.chat?.id;
  if (!from || !chat || (msg && msg.chat.type !== "private")) return;
  if (cq) await tg("answerCallbackQuery", { callback_query_id: cq.id });
  const text = (msg?.text || "").trim();
  const say = (t, extra) => tg("sendMessage", { chat_id: chat, text: t, ...extra });
  const show = (t, rows) => cq ? tg("editMessageText", { chat_id: chat, message_id: cq.message.message_id, text: t, ...kb(rows) }) : say(t, kb(rows));
  if (/^\/claim\b/.test(text)) { if (io.claim && text.split(/\s+/)[1] === io.claim) { cfg.owner = from.id; cfg.st = {}; return say("✅ তুমি এখন এই বটের মালিক। /start চাপো।"); } return say("কোড ঠিক নয়।"); }
  if (!cfg.owner || cfg.owner !== from.id) { if (/^\/start/.test(text)) await say(cfg.owner ? "এটা একটা ব্যক্তিগত বট।" : "বটটা এখনও কারও নামে নেই। অ্যাডমিন পেজ থেকে কোড নিয়ে পাঠাও:\n/claim কোড"); return; }
  const post = id => cfg.posts.find(p => p.id === id), act = () => post(cfg.active), onT = () => cfg.targets.filter(t => t.on);
  const nat = (a, b) => a.title.localeCompare(b.title, "bn");

  const main = () => show(`📢 ব্রডকাস্ট\nActive পোস্ট: ${act()?.name || "নেই"}\nচালু চ্যাট: ${onT().length}/${cfg.targets.length}\nঅ্যাকাউন্ট: ${cfg.session ? "লগইন আছে" : "লগইন নেই"}`, [[btn("📝 পোস্ট সমূহ", "p"), btn("📡 চ্যাট সমূহ", "t")], [btn("🚀 পাঠাও", "s"), btn("📊 স্ট্যাটাস", "st")]]);
  const postsScr = () => show("📝 পোস্ট সমূহ (✅ = Active)", [...cfg.posts.map(p => [btn((p.id === cfg.active ? "✅ " : "") + p.name + ` (${p.items.length})`, "p:" + p.id)]), [btn("➕ নতুন পোস্ট", "n")], [btn("⬅️ মেনু", "m")]]);
  const postView = id => { const p = post(id); if (!p) return postsScr(); return show(`📝 ${p.name}\nমেসেজ: ${p.items.length}টি\n${p.id === cfg.active ? "✅ এটাই Active" : "Active নয়"}`, [[btn(p.id === cfg.active ? "✅ Active" : "✅ Active করো", "pa:" + id), btn("👁 দেখো", "pv:" + id)], [btn("✏️ নাম বদলাও", "pr:" + id), btn("🗑 মোছো", "pd:" + id)], [btn("⬅️ ফিরে", "p")]]); };
  const targetsScr = () => show(`📡 চ্যাট সমূহ (🟢 চালু, ⚪ বন্ধ)\nনামে চাপলে চালু/বন্ধ হবে।`, [...cfg.targets.map(t => [btn((t.on ? "🟢 " : "⚪ ") + t.title, "tt:" + t.k), btn("🗑", "td:" + t.k)]), [btn("➕ যোগ করো", "ta")], [btn("⬅️ মেনু", "m")]]);
  const listScr = pg => {
    const all = [...(cfg.dl || [])].sort(nat), pages = Math.max(1, Math.ceil(all.length / PER)); pg = Math.min(Math.max(0, pg), pages - 1);
    const rows = all.slice(pg * PER, pg * PER + PER).map(d => [btn((cfg.targets.some(t => t.k === d.k) ? "✅ " : "➕ ") + d.title, `tp:${d.k}:${pg}`)]);
    const nav = []; if (pg > 0) nav.push(btn("◀", "tl:" + (pg - 1))); nav.push(btn("🔄", "tr")); if (pg < pages - 1) nav.push(btn("▶", "tl:" + (pg + 1)));
    return show(`📋 তোমার গ্রুপ/চ্যানেল (${all.length}) — পাতা ${pg + 1}/${pages}\nচাপলে যোগ/বাদ হবে।`, [...rows, nav, [btn("✔️ শেষ", "t")]]);
  };
  const addT = d => { if (!cfg.targets.some(t => t.k === d.k)) cfg.targets.push({ ...d, on: true }); };

  if (cq) {
    const [k, a, b] = cq.data.split(":");
    if (k === "m") { cfg.st = {}; return main(); }
    if (k === "p") return a ? postView(a) : postsScr();
    if (k === "pa") { if (post(a)) cfg.active = a; return postView(a); }
    if (k === "pv") { const p = post(a); if (p?.b?.length) await tg("copyMessages", { chat_id: chat, from_chat_id: chat, message_ids: p.b }); return; }
    if (k === "pr") { cfg.st = { mode: "rename", id: a }; return say("নতুন নাম লেখো:"); }
    if (k === "pd") return show(`"${post(a)?.name}" মুছবে?`, [[btn("✅ হ্যাঁ", "pdy:" + a), btn("❌ না", "p:" + a)]]);
    if (k === "pdy") { cfg.posts = cfg.posts.filter(p => p.id !== a); if (cfg.active === a) cfg.active = cfg.posts[0]?.id || null; return postsScr(); }
    if (k === "n") { cfg.st = { mode: "name" }; return say("নতুন পোস্টের নাম লেখো (যেমন: অফার ১):"); }
    if (k === "cancel") { cfg.st = {}; return main(); }
    if (k === "done") {
      const st = cfg.st; if (st.mode !== "collect") return main();
      if (!st.b?.length) return say("এখনও কোনো মেসেজ পাঠাওনি। মেসেজ পাঠাও, তারপর ✅ শেষ চাপো।");
      if (!cfg.session) return say(NOLOGIN);
      const ids = await io.gram.mapMessages(cfg, st.start, io.now());
      if (!ids.length) return say("তোমার অ্যাকাউন্টে মেসেজগুলো খুঁজে পাইনি। একটু পরে আবার ✅ শেষ চাপো।");
      const p = { id: io.rid(), name: st.name, items: ids, b: st.b }; cfg.posts.push(p); cfg.active = p.id; cfg.st = {};
      return say(`✅ "${p.name}" সেভ হয়েছে (${ids.length}টি মেসেজ) আর এটাই এখন Active।${ids.length !== st.b.length ? `\n(তুমি ${st.b.length}টি পাঠিয়েছিলে, ${ids.length}টি পেয়েছি)` : ""}`, kb([[btn("🚀 পাঠাও", "s"), btn("⬅️ মেনু", "m")]]));
    }
    if (k === "t") return targetsScr();
    if (k === "tt") { const t = cfg.targets.find(x => x.k === a); if (t) t.on = !t.on; return targetsScr(); }
    if (k === "td") { cfg.targets = cfg.targets.filter(x => x.k !== a); return targetsScr(); }
    if (k === "ta") return show("কীভাবে যোগ করবে?", [[btn("🔎 username/লিংক দিয়ে", "tu")], [btn("📋 আমার তালিকা থেকে", "tl:0")], [btn("⬅️ ফিরে", "t")]]);
    if (k === "tu") { cfg.st = { mode: "username" }; return say("@username বা t.me লিংক লেখো (একসাথে অনেকগুলো হলে প্রতি লাইনে একটা):"); }
    if (k === "tl" || k === "tr") {
      if (!cfg.session) return say(NOLOGIN);
      if (k === "tr" || !cfg.dl) { await tg("answerCallbackQuery", { callback_query_id: cq.id, text: "তালিকা আনছি…" }); cfg.dl = await io.gram.dialogs(cfg); }
      return listScr(k === "tr" ? 0 : Number(a || 0));
    }
    if (k === "tp") { const d = (cfg.dl || []).find(x => x.k === a); if (d) { if (cfg.targets.some(t => t.k === a)) cfg.targets = cfg.targets.filter(t => t.k !== a); else addT(d); } return listScr(Number(b || 0)); }
    if (k === "s") {
      const miss = []; if (!cfg.session) miss.push("অ্যাকাউন্ট লগইন নেই"); if (!act()) miss.push("কোনো Active পোস্ট নেই"); if (!onT().length) miss.push("কোনো চ্যাট চালু নেই");
      if (miss.length) return show("⚠️ আগে ঠিক করো:\n• " + miss.join("\n• "), [[btn("⬅️ মেনু", "m")]]);
      return show(`🚀 পাঠানোর আগে দেখে নাও\nপোস্ট: ${act().name} (${act().items.length}টি মেসেজ)\nচ্যাট: ${onT().length}টি\n\nতোমার নিজের অ্যাকাউন্ট থেকে যাবে।`, [[btn("✅ নিশ্চিত, পাঠাও", "sy")], [btn("❌ বাতিল", "m")]]);
    }
    if (k === "sy") {
      const cur = io.curJob; if (cur && cur.status === "run" && io.now() * 1000 - (cur.hb || 0) < 120000) return say("একটা কাজ এখনও চলছে। /start → 📊 স্ট্যাটাস দেখো।");
      if (!cfg.session || !act() || !onT().length) return main();
      const r = await say("⏳ শুরু হচ্ছে…");
      return { job: { id: cq.id, name: act().name, ids: act().items, targets: onT().map(({ k, t, id, hash, title }) => ({ k, t, id, hash, title })), i: 0, ok: 0, fail: [], status: "run", chat, mid: r.result?.message_id, hb: io.now() * 1000 } };
    }
    if (k === "st") { const j = io.curJob; return show(j ? `📊 শেষ কাজ: ${j.name}\nঅবস্থা: ${{ run: "চলছে", paused: "থেমে আছে", done: "শেষ" }[j.status] || j.status}\nসফল ${j.ok}/${j.targets.length}${j.fail.length ? "\nব্যর্থ:\n" + j.fail.slice(0, 15).map(f => `• ${f.title} — ${f.why}`).join("\n") : ""}` : "এখনও কোনো কাজ চালানো হয়নি।", [...(j?.status === "paused" ? [[btn("▶️ চালিয়ে যাও", "rs")]] : []), [btn("⬅️ মেনু", "m")]]); }
    if (k === "rs") { const j = io.curJob; if (j?.status === "paused") { j.status = "run"; j.hb = io.now() * 1000; j.mid = (await say("⏳ আবার শুরু হচ্ছে…")).result?.message_id; return { job: j }; } return main(); }
    return;
  }
  const st = cfg.st;
  if (text === "/start" || text === "/menu") { cfg.st = {}; return main(); }
  if (st.mode === "collect") { st.b.push(msg.message_id); return tg("setMessageReaction", { chat_id: chat, message_id: msg.message_id, reaction: [{ type: "emoji", emoji: "👍" }] }); }
  if (st.mode === "name" && text) { const r = await say(`"${text}" — এখন পোস্টের মেসেজগুলো পাঠাও (লেখা, ছবি, ভিডিও, ক্যাপশনসহ, যতগুলো খুশি)। শেষ হলে ✅ শেষ চাপো।`, kb([[btn("✅ শেষ", "done"), btn("❌ বাতিল", "cancel")]])); cfg.st = { mode: "collect", name: text, b: [], start: r.result?.date || io.now() }; return; }
  if (st.mode === "rename" && text) { const p = post(st.id); if (p) p.name = text; cfg.st = {}; return p ? say(`✅ নাম বদলেছে: ${text}`, kb([[btn("⬅️ পোস্ট", "p:" + st.id)]])) : main(); }
  if (st.mode === "username" && text) {
    if (!cfg.session) return say(NOLOGIN); const ok = [], bad = [];
    for (const l of text.split("\n").map(x => x.trim()).filter(Boolean)) { const d = await io.gram.lookup(cfg, l); if (d) { addT(d); ok.push(d.title); } else bad.push(l); }
    cfg.st = {}; return say(`${ok.length ? "✅ যোগ হয়েছে: " + ok.join(", ") : ""}${bad.length ? `\n❓ পাইনি (public username লাগবে, নইলে 'আমার তালিকা থেকে' বাছো): ${bad.join(", ")}` : ""}`.trim(), kb([[btn("📡 চ্যাট সমূহ", "t")]]));
  }
  return main();
}

export async function runJob(cfg, job, io) {
  const { tg } = io, t0 = Date.now(), tot = job.targets.length; let g;
  const edit = (t, rows) => job.mid && tg("editMessageText", { chat_id: job.chat, message_id: job.mid, text: t, ...(rows ? kb(rows) : {}) });
  try {
    g = await io.gram.open(cfg);
    for (; job.i < tot; job.i++) {
      if (Date.now() - t0 > io.budget) { job.status = "paused"; break; }
      const t = job.targets[job.i]; job.hb = Date.now(); let tries = 0;
      for (;;) {
        try { await g.send(job.ids, t); job.ok++; break; }
        catch (e) {
          const sec = Number(e.seconds || (/FLOOD_WAIT_(\d+)/.exec(e.errorMessage || "") || [])[1] || 0);
          if (sec && sec <= 30 && tries++ < 1) { await io.sleep((sec + 1) * 1000); continue; }
          if (sec > 30) job.status = "paused"; else job.fail.push({ title: t.title, why: io.why(e) });
          break;
        }
      }
      if (job.status === "paused") break;
      if ((job.i + 1) % 3 === 0) { await io.saveJob(job); await edit(`⏳ পাঠানো হচ্ছে… ${job.i + 1}/${tot}`); }
      await io.sleep(1500 + Math.random() * 2500);
    }
    if (job.status === "run") job.status = "done";
  } catch (e) { job.status = "paused"; job.err = String(e?.message || e).slice(0, 120); }
  finally { try { await g?.close(); } catch {} }
  await io.saveJob(job);
  const fails = job.fail.length ? "\n\n❌ ব্যর্থ:\n" + job.fail.slice(0, 20).map(f => `• ${f.title} — ${f.why}`).join("\n") : "";
  if (job.status === "done") return edit(`✅ শেষ: ${job.ok}/${tot}টিতে গেছে${fails}`, [[btn("⬅️ মেনু", "m")]]);
  return edit(`⏸ থেমে গেছে: সফল ${job.ok}, বাকি ${tot - job.i}টি${job.err ? "\nকারণ: " + job.err : ""}${fails}`, [[btn("▶️ চালিয়ে যাও", "rs")], [btn("⬅️ মেনু", "m")]]);
}
