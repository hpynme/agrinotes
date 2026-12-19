const btn = (t, d) => ({ text: t, callback_data: d });
const kb = rows => ({ reply_markup: { inline_keyboard: rows } });
const NOLOGIN = "আগে লগইন করো: /start → 🔑 লগইন করো";
const CODE_HELP = "৪/৪ Telegram অ্যাপে (\"Telegram\" নামের চ্যাটে) একটা কোড এসেছে।\n\n⚠️ কোডটা সরাসরি লিখো না, Telegram ধরে ফেলে বাতিল করে দেয়। অঙ্কগুলোর মাঝে স্পেস দিয়ে লেখো, যেমন:\n1 2 3 4 5";
const LE = { PHONE_NUMBER_INVALID: "ফোন নম্বর ঠিক নয়", PHONE_CODE_INVALID: "কোড ভুল", PHONE_CODE_EXPIRED: "কোডের মেয়াদ শেষ বা বাতিল হয়ে গেছে", PASSWORD_HASH_INVALID: "2-step পাসওয়ার্ড ভুল", API_ID_INVALID: "api_id বা api_hash ভুল", FLOOD: "Telegram কিছুক্ষণ থামতে বলছে, একটু পরে চেষ্টা করো", PHONE_PASSWORD_FLOOD: "অনেকবার চেষ্টা হয়েছে, একটু পরে করো", PHONE_NUMBER_BANNED: "এই নম্বর Telegram-এ নিষিদ্ধ" };
const loginErr = e => { const m = String(e?.errorMessage || e?.message || ""), k = Object.keys(LE).find(x => m.includes(x)); return k ? LE[k] : "ব্যর্থ: " + m.slice(0, 100); };
const PER = 8;
const LINK = /^https?:\/\/t\.me\/(c\/\d+|[A-Za-z0-9_]{4,32})\/\d+/i;

export async function handleBc(u, cfg, io) {
  const { tg } = io; cfg.posts = cfg.posts || []; cfg.targets = cfg.targets || []; cfg.st = cfg.st || {};
  const cq = u.callback_query, msg = u.message, from = (cq || msg)?.from, chat = cq ? cq.message.chat.id : msg?.chat?.id;
  if (!from || !chat || (msg && msg.chat.type !== "private")) return;
  if (cq) await tg("answerCallbackQuery", { callback_query_id: cq.id });
  const text = (msg?.text || "").trim();
  const say = (t, extra) => tg("sendMessage", { chat_id: chat, text: t, ...extra });
  const show = (t, rows) => cq ? tg("editMessageText", { chat_id: chat, message_id: cq.message.message_id, text: t, ...kb(rows) }) : say(t, kb(rows));
  if (!cfg.owner && /^\/start/.test(text)) cfg.owner = from.id;
  if (!cfg.owner) return;
  if (cfg.owner !== from.id) { if (/^\/start/.test(text)) await say("এটা একটা ব্যক্তিগত বট।"); return; }
  const post = id => cfg.posts.find(p => p.id === id), act = () => post(cfg.active), onT = () => cfg.targets.filter(t => t.on);
  const nat = (a, b) => a.title.localeCompare(b.title, "bn");

  const main = () => show(`📢 ব্রডকাস্ট\nActive পোস্ট: ${act()?.name || "নেই"}\nচালু চ্যাট: ${onT().length}/${cfg.targets.length}\nঅ্যাকাউন্ট: ${cfg.session ? "লগইন আছে" + (cfg.me?.name ? " (" + cfg.me.name + ")" : "") : "লগইন নেই"}`, [[btn("📝 পোস্ট সমূহ", "p"), btn("📡 চ্যাট সমূহ", "t")], [btn("🚀 পাঠাও", "s"), btn("📊 স্ট্যাটাস", "st")], [cfg.session ? btn("🚪 লগআউট", "lo") : btn("🔑 লগইন করো", "li")], ...(cfg.isOwner ? [[btn("👥 ইউজার", "u")]] : [])]);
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

  const busy = () => { const c = io.curJob; return c && c.status === "run" && io.now() * 1000 - (c.hb || 0) < 120000; };
  const mkJob = (p, id, mid) => ({ id, name: p.name, ids: p.items, src: p.link || null, drop: cfg.mode === "copy", targets: onT().map(({ k, t, id, hash, title }) => ({ k, t, id, hash, title })), ok: 0, fail: [], status: "run", chat, mid, hb: io.now() * 1000, fast: true });
  const startLogin = () => {
    if (!cfg.api?.id) { cfg.st = { mode: "li_id" }; return say("🔑 একবারের লগইন (পরে আর লাগবে না)\n\n১/৪ api_id লেখো।\n(my.telegram.org → ফোন নম্বর দিয়ে লগইন → API development tools থেকে পাবে)"); }
    if (!cfg.api.hash) { cfg.st = { mode: "li_hash" }; return say("২/৪ api_hash লেখো:"); }
    cfg.st = { mode: "li_phone" }; return say("৩/৪ তোমার Telegram অ্যাকাউন্টের ফোন নম্বর লেখো (দেশ কোডসহ, যেমন +8801712345678):");
  };
  const sendCode = async phone => { try { const r = await io.login.sendCode(cfg, phone); cfg.login = { phone, hash: r.hash, sess: r.sess }; cfg.st = { mode: "li_code" }; return say(CODE_HELP); } catch (e) { cfg.st = { mode: "li_phone" }; return say("❌ " + loginErr(e) + "\nআবার নম্বর লেখো:"); } };
  const tryVerify = async (code, pw) => {
    try {
      const r = await io.login.verify(cfg, cfg.login, code, pw);
      if (r.need2fa) { cfg.login.sess = r.sess; cfg.login.need2fa = true; cfg.st = { mode: "li_pw" }; return say("🔐 তোমার অ্যাকাউন্টে 2-step পাসওয়ার্ড আছে। সেটা লেখো (পড়ার পর আমি মেসেজটা মুছে দেব):"); }
      cfg.session = r.session; cfg.me = r.me; delete cfg.login; cfg.st = {}; cfg.dl = null;
      return say(`✅ লগইন হয়েছে: ${r.me.name}${r.me.username ? " (@" + r.me.username + ")" : ""}\nএটা সেভ থাকবে, আর কখনো দিতে হবে না।`, kb([[btn("📢 মেনু", "m")]]));
    } catch (e) {
      const m = String(e?.errorMessage || e?.message || "");
      if (/PHONE_CODE_(EXPIRED|INVALID)/.test(m)) return say("❌ " + loginErr(e) + "\nনতুন কোড নিয়ে অঙ্কের মাঝে স্পেস দিয়ে লেখো।", kb([[btn("🔁 নতুন কোড পাঠাও", "lr")]]));
      if (/PASSWORD_HASH_INVALID/.test(m)) { cfg.st = { mode: "li_pw" }; return say("❌ " + loginErr(e) + "\nআবার লেখো:"); }
      return say("❌ " + loginErr(e), kb([[btn("🔁 আবার শুরু করো", "li")]]));
    }
  };

  if (cq) {
    const [k, a, b] = cq.data.split(":");
    if (k === "li") { delete cfg.login; return startLogin(); }
    if (k === "lr") return cfg.login?.phone ? sendCode(cfg.login.phone) : startLogin();
    if (k === "lo") return show("লগআউট করবে? (আবার লগইন করতে হবে)", [[btn("✅ হ্যাঁ", "loy"), btn("❌ না", "m")]]);
    if (k === "loy") { delete cfg.session; delete cfg.me; delete cfg.dl; return main(); }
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
      if (st.links?.length && st.links.length === st.b.length) {
        const src = await io.gram.linkSource(cfg, st.links[0]);
        if (!src) return say("❌ লিংকটা খুলতে পারিনি। পোস্টটা public চ্যানেলের হতে হবে, প্রাইভেট হলে তোমার অ্যাকাউন্টকে সেখানে সদস্য থাকতে হবে।");
        const lp = { id: io.rid(), name: st.name, link: src, items: [src.msg], b: st.b }; cfg.posts.push(lp); cfg.active = lp.id; cfg.st = {};
        return say(`✅ "${lp.name}" সেভ হয়েছে (লিংক পোস্ট: ${src.title}) আর এটাই এখন Active।`, kb([[btn("🚀 পাঠাও", "s"), btn("⬅️ মেনু", "m")]]));
      }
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
    if (k === "sm") cfg.mode = cfg.mode === "copy" ? "fwd" : "copy";
    if (k === "s" || k === "sm") {
      const miss = []; if (!cfg.session) miss.push("অ্যাকাউন্ট লগইন নেই"); if (!act()) miss.push("কোনো Active পোস্ট নেই"); if (!onT().length) miss.push("কোনো চ্যাট চালু নেই");
      if (miss.length) return show("⚠️ আগে ঠিক করো:\n• " + miss.join("\n• "), [[btn("⬅️ মেনু", "m")]]);
      const cp = cfg.mode === "copy";
      return show(`🚀 পাঠানোর আগে দেখে নাও\nপোস্ট: ${act().name} (${act().link ? "লিংক পোস্ট" : act().items.length + "টি মেসেজ"})\nচ্যাট: ${onT().length}টি\nধরন: ${cp ? "কপি (লেখকের নাম ছাড়া)" : "ফরোয়ার্ড (লেখকসহ)"}\n\nতোমার নিজের অ্যাকাউন্ট থেকে, এক ঝটকায় (দ্রুত) যাবে।\n(সরাসরি পাঠাতে /send লেখো)`, [[btn("✅ নিশ্চিত, পাঠাও", "sy")], [btn(cp ? "🔀 ফরোয়ার্ড করো (লেখকসহ)" : "📋 কপি করো (লেখক ছাড়া)", "sm")], [btn("❌ বাতিল", "m")]]);
    }
    if (k === "sy") {
      if (busy()) return say("একটা কাজ এখনও চলছে। /start → 📊 স্ট্যাটাস দেখো।");
      if (!cfg.session || !act() || !onT().length) return main();
      const r = await say("⚡ শুরু হচ্ছে…");
      return { job: mkJob(act(), cq.id, r.result?.message_id) };
    }
    if (k === "st") { const j = io.curJob; return show(j ? `📊 শেষ কাজ: ${j.name}\nঅবস্থা: ${{ run: "চলছে", paused: "থেমে আছে", done: "শেষ" }[j.status] || j.status}\nসফল ${j.ok}/${j.targets.length}${j.fail.length ? "\nব্যর্থ:\n" + j.fail.slice(0, 15).map(f => `• ${f.title} — ${f.why}`).join("\n") : ""}` : "এখনও কোনো কাজ চালানো হয়নি।", [...(j?.status === "paused" ? [[btn("▶️ চালিয়ে যাও", "rs")]] : []), [btn("⬅️ মেনু", "m")]]); }
    if (k === "rs") { const j = io.curJob; if (j?.status === "paused") { j.status = "run"; j.hb = io.now() * 1000; j.mid = (await say("⏳ আবার শুরু হচ্ছে…")).result?.message_id; return { job: j }; } return main(); }
    return;
  }
  const st = cfg.st;
  if (text === "/start" || text === "/menu") { cfg.st = {}; return main(); }
  if (/^\/send\b/i.test(text)) {
    cfg.st = {}; const q = text.split(/\s+/).slice(1).join(" ").trim().toLowerCase(), p = q ? cfg.posts.find(x => x.name.toLowerCase().includes(q)) : act();
    const miss = []; if (!cfg.session) miss.push("অ্যাকাউন্ট লগইন নেই (/start → 🔑 লগইন করো)"); if (!p) miss.push(q ? `"${q}" নামে কোনো পোস্ট নেই` : "কোনো Active পোস্ট নেই"); if (!onT().length) miss.push("কোনো চ্যাট চালু নেই");
    if (miss.length) return say("⚠️ পাঠানো যাচ্ছে না:\n• " + miss.join("\n• "));
    if (busy()) return say("একটা কাজ এখনও চলছে। /start → 📊 স্ট্যাটাস দেখো।");
    const r = await say(`⚡ পাঠানো শুরু: ${p.name} → ${onT().length}টি চ্যাট`);
    return { job: mkJob(p, String(msg.message_id), r.result?.message_id) };
  }
  if (st.mode?.startsWith("li_") && text) {
    const del = () => tg("deleteMessage", { chat_id: chat, message_id: msg.message_id });
    if (st.mode === "li_id") { if (!/^\d{3,12}$/.test(text)) return say("api_id শুধু সংখ্যা। আবার লেখো:"); cfg.api = { ...(cfg.api || {}), id: text }; cfg.st = { mode: "li_hash" }; return say("২/৪ এবার api_hash লেখো:"); }
    if (st.mode === "li_hash") { await del(); if (!/^[a-f0-9]{32}$/i.test(text)) return say("api_hash ৩২ অক্ষরের (a-f আর 0-9)। আবার লেখো:"); cfg.api = { ...(cfg.api || {}), hash: text }; cfg.st = { mode: "li_phone" }; return say("৩/৪ তোমার Telegram অ্যাকাউন্টের ফোন নম্বর লেখো (দেশ কোডসহ, যেমন +8801712345678):"); }
    if (st.mode === "li_phone") { const ph = text.replace(/[\s-]/g, ""); if (!/^\+?\d{8,15}$/.test(ph)) return say("নম্বরটা ঠিক মনে হচ্ছে না। +8801712345678 এভাবে লেখো:"); return sendCode(ph.startsWith("+") ? ph : "+" + ph); }
    if (st.mode === "li_code") { await del(); const code = text.replace(/\D/g, ""); if (code.length < 5) return say("কোডটা ৫-৬ অঙ্কের। স্পেস দিয়ে লেখো, যেমন: 1 2 3 4 5"); return tryVerify(code, ""); }
    if (st.mode === "li_pw") { await del(); return tryVerify("", text); }
  }
  if (st.mode === "collect") { st.b.push(msg.message_id); if (text && LINK.test(text)) (st.links = st.links || []).push(text); return tg("setMessageReaction", { chat_id: chat, message_id: msg.message_id, reaction: [{ type: "emoji", emoji: "👍" }] }); }
  if (st.mode === "name" && text) { const r = await say(`"${text}" — এখন পোস্টের মেসেজগুলো পাঠাও (লেখা, ছবি, ভিডিও, ক্যাপশনসহ, যতগুলো খুশি)। শেষ হলে ✅ শেষ চাপো।\n\n(অথবা কোনো চ্যানেল পোস্টের লিংক পাঠাও, সেই পোস্টটাই ফরোয়ার্ড হবে।)`, kb([[btn("✅ শেষ", "done"), btn("❌ বাতিল", "cancel")]])); cfg.st = { mode: "collect", name: text, b: [], start: r.result?.date || io.now() }; return; }
  if (st.mode === "rename" && text) { const p = post(st.id); if (p) p.name = text; cfg.st = {}; return p ? say(`✅ নাম বদলেছে: ${text}`, kb([[btn("⬅️ পোস্ট", "p:" + st.id)]])) : main(); }
  if (st.mode === "username" && text) {
    if (!cfg.session) return say(NOLOGIN); const ok = [], bad = [];
    for (const l of text.split("\n").map(x => x.trim()).filter(Boolean)) { const d = await io.gram.lookup(cfg, l); if (d) { addT(d); ok.push(d.title); } else bad.push(l); }
    cfg.st = {}; return say(`${ok.length ? "✅ যোগ হয়েছে: " + ok.join(", ") : ""}${bad.length ? `\n❓ পাইনি (public username লাগবে, নইলে 'আমার তালিকা থেকে' বাছো): ${bad.join(", ")}` : ""}`.trim(), kb([[btn("📡 চ্যাট সমূহ", "t")]]));
  }
  return main();
}

export async function runJob(cfg, job, io) {
  const { tg } = io, t0 = Date.now(), tot = job.targets.length, conc = job.fast ? (io.conc || 8) : 1; let g, hold = 0, stop = false, last = 0, saving = false;
  if (!job.todo) job.todo = job.targets.map((_, i) => i);
  const edit = (t, rows) => job.mid && tg("editMessageText", { chat_id: job.chat, message_id: job.mid, text: t, ...(rows ? kb(rows) : {}) });
  const worker = async () => {
    while (!stop && job.todo.length) {
      if (Date.now() - t0 > io.budget) { stop = true; job.status = "paused"; break; }
      const idx = job.todo.shift(), t = job.targets[idx]; job.hb = Date.now(); let tries = 0;
      for (;;) {
        const w = hold - Date.now(); if (w > 0) await io.sleep(w);
        try { await g.send(job.ids, t, { from: job.src, drop: job.drop }); job.ok++; break; }
        catch (e) {
          const sec = Number(e.seconds || (/FLOOD_WAIT_(\d+)/.exec(e.errorMessage || "") || [])[1] || 0);
          if (sec && sec <= 30 && tries++ < 2) { hold = Math.max(hold, Date.now() + (sec + 1) * 1000); continue; }
          if (sec > 30) { job.todo.unshift(idx); stop = true; job.status = "paused"; job.flood = sec; } else job.fail.push({ title: t.title, why: io.why(e) });
          break;
        }
      }
      if (stop) break;
      const done = job.ok + job.fail.length;
      if (done - last >= 5 && !saving) { saving = true; last = done; try { await io.saveJob(job); await edit(`⏳ পাঠানো হচ্ছে… ${done}/${tot}`); } finally { saving = false; } }
      if (!job.fast) await io.sleep(1500 + Math.random() * 2500);
    }
  };
  try { g = await io.gram.open(cfg); await Promise.all(Array.from({ length: conc }, worker)); if (job.status === "run") job.status = job.todo.length ? "paused" : "done"; }
  catch (e) { job.status = "paused"; job.err = String(e?.message || e).slice(0, 120); }
  finally { try { await g?.close(); } catch {} }
  await io.saveJob(job);
  const fails = job.fail.length ? "\n\n❌ ব্যর্থ:\n" + job.fail.slice(0, 20).map(f => `• ${f.title} — ${f.why}`).join("\n") : "";
  if (job.status === "done") return edit(`✅ শেষ: ${job.ok}/${tot}টিতে গেছে${fails}`, [[btn("⬅️ মেনু", "m")]]);
  return edit(`⏸ থেমে গেছে: সফল ${job.ok}, বাকি ${job.todo.length}টি${job.flood ? `\nTelegram ${job.flood} সেকেন্ড থামতে বলেছে` : ""}${job.err ? "\nকারণ: " + job.err : ""}${fails}`, [[btn("▶️ চালিয়ে যাও", "rs")], [btn("⬅️ মেনু", "m")]]);
}

const nameOf = x => [x?.first_name, x?.last_name].filter(Boolean).join(" ") || (x?.username && "@" + x.username) || String(x?.id);
export const LEGACY = ["posts", "targets", "active", "session", "me", "api", "login", "dl", "st", "mode"];
export function legacyWs(g) { if (!LEGACY.some(k => g[k] !== undefined)) return null; const w = {}; for (const k of LEGACY) if (g[k] !== undefined) { w[k] = g[k]; delete g[k]; } return w; }

// অ্যাক্সেস + ইউজার ম্যানেজমেন্ট। g = গ্লোবাল (owner, allowed, names), store = { get(uid), del(uid) }
export async function routeBc(u, g, store, io) {
  const { tg } = io, cq = u.callback_query, msg = u.message, from = (cq || msg)?.from, chat = cq ? cq.message.chat.id : msg?.chat?.id;
  if (!from || !chat || (msg && msg.chat.type !== "private")) return null;
  g.allowed = g.allowed || []; g.names = g.names || {}; const text = (msg?.text || "").trim();
  if (!g.owner && /^\/start/.test(text)) g.owner = from.id;
  if (!g.owner) return null;
  const isOwner = g.owner === from.id;
  if (!isOwner && !g.allowed.includes(from.id)) { if (/^\/start/.test(text)) await tg("sendMessage", { chat_id: chat, text: `এই বট ব্যক্তিগত। ব্যবহার করতে চাইলে তোমার ID অ্যাডমিনকে দাও:\n${from.id}` }); return null; }
  g.names[from.id] = nameOf(from);
  const say = (t, extra) => tg("sendMessage", { chat_id: chat, text: t, ...extra });
  const rows = () => [...g.allowed.map(id => [{ text: `🗑 ${g.names[id] || id} (${id})`, callback_data: "ur:" + id }]), [{ text: "➕ ইউজার যোগ", callback_data: "ua" }], [{ text: "⬅️ মেনু", callback_data: "m" }]];
  const usersScr = () => { const t = `👥 অনুমতি পাওয়া ইউজার (${g.allowed.length})\nতারা নিজের অ্যাকাউন্টে লগইন করে আলাদাভাবে ব্যবহার করবে। 🗑 চাপলে সরে যাবে (তার সব ডেটা মুছে যাবে)।`; return cq ? tg("editMessageText", { chat_id: chat, message_id: cq.message.message_id, text: t, reply_markup: { inline_keyboard: rows() } }) : say(t, { reply_markup: { inline_keyboard: rows() } }); };
  const add = async id => { if (!id || id === g.owner) return say("এটা মালিকের ID, যোগ করতে হবে না।"); if (g.allowed.includes(id)) return say("এই ID আগেই যোগ করা আছে।"); g.allowed.push(id); await tg("sendMessage", { chat_id: id, text: "✅ অ্যাডমিন তোমাকে এই বট ব্যবহারের অনুমতি দিয়েছে। /start চাপো, তারপর 🔑 লগইন করো।" }); return say(`✅ যোগ হয়েছে: ${g.names[id] || id} (${id})\n(সে বটে /start না দিয়ে থাকলে আগে একবার /start দিতে বলো, তাহলেই জানতে পারবে।)`); };
  const del = async id => { g.allowed = g.allowed.filter(x => x !== id); await store.del(id); };
  if (isOwner) {
    if (msg?.users_shared && g.addMode) { g.addMode = false; for (const x of (msg.users_shared.users || [])) await add(x.user_id); return { handled: true }; }
    if (/^\/users\b/.test(text)) { await usersScr(); return { handled: true }; }
    const m1 = /^\/(adduser|allow)\s+(\d{5,})/i.exec(text); if (m1) { await add(Number(m1[2])); return { handled: true }; }
    const m2 = /^\/(removeuser|remove|deny)\s+(\d{5,})/i.exec(text); if (m2) { await del(Number(m2[2])); await say("✅ সরানো হয়েছে।"); return { handled: true }; }
    if (/^\/(adduser|allow)\b/i.test(text)) { await say("লেখো: /adduser 123456789\n(অথবা /users থেকে ➕ চাপো)"); return { handled: true }; }
    if (cq) {
      const [k, a] = cq.data.split(":");
      if (k === "u") { await tg("answerCallbackQuery", { callback_query_id: cq.id }); await usersScr(); return { handled: true }; }
      if (k === "ua") { await tg("answerCallbackQuery", { callback_query_id: cq.id }); g.addMode = true; await say("কাকে যোগ করবে? নিচের বোতামে চেপে বাছো, অথবা লেখো: /adduser 123456789", { reply_markup: { keyboard: [[{ text: "👤 ইউজার বেছে নাও", request_users: { request_id: 2, user_is_bot: false, max_quantity: 5 } }]], resize_keyboard: true, one_time_keyboard: true } }); return { handled: true }; }
      if (k === "ur") { await tg("answerCallbackQuery", { callback_query_id: cq.id }); await tg("editMessageText", { chat_id: chat, message_id: cq.message.message_id, text: `${g.names[a] || a} (${a}) কে সরাবে? তার সব পোস্ট, চ্যাট আর লগইন মুছে যাবে।`, reply_markup: { inline_keyboard: [[{ text: "✅ হ্যাঁ", callback_data: "ury:" + a }, { text: "❌ না", callback_data: "u" }]] } }); return { handled: true }; }
      if (k === "ury") { await tg("answerCallbackQuery", { callback_query_id: cq.id }); await del(Number(a)); await usersScr(); return { handled: true }; }
    }
  }
  const ws = await store.get(from.id);
  ws.owner = from.id; ws.isOwner = isOwner; ws.botUser = g.botUser;
  if (!isOwner && !(ws.api?.id && ws.api?.hash)) { const ow = await store.get(g.owner); if (ow.api?.id && ow.api?.hash) ws.api = { ...ow.api }; }
  const res = await handleBc(u, ws, { ...io, curJob: await io.loadJob(from.id) });
  return { ws, uid: from.id, job: res?.job };
}
