"use client";
import "./ahad.css";
import { useEffect, useRef, useState } from "react";
const nk = s => { const m = s.replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).match(/^\s*(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : Infinity; };
const cmp = (x, y) => (nk(x.name) - nk(y.name)) || x.name.localeCompare(y.name, "bn", { numeric: true });
const api = async (url, body, method = "POST") => { try { const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); return { ...j, ok: r.ok && j.ok !== false, status: r.status }; } catch (e) { return { ok: false, error: "নেটওয়ার্ক সমস্যা" }; } };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sz = n => n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.ceil(n / 1e3) + " KB";
const put = (href, headers, file, onp) => new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open("PUT", href); Object.entries(headers || {}).forEach(([k, v]) => { try { x.setRequestHeader(k, v); } catch {} }); x.upload.onprogress = e => e.lengthComputable && onp(e.loaded / e.total); x.onload = () => x.status < 300 ? res() : rej(new Error("PUT " + x.status)); x.onerror = () => rej(new Error("net")); x.send(file); });
const src = p => "/api/img?p=" + encodeURIComponent(p);

export default function Admin() {
  const [auth, setAuth] = useState(null), [pw, setPw] = useState(""), [err, setErr] = useState(""), [tab, setTab] = useState("up"), [d, setD] = useState(null);
  const [bk, setBk] = useState(""), [ch, setCh] = useState(""), [sc, setSc] = useState(""), [quick, setQuick] = useState(null), [qn, setQn] = useState("");
  const [files, setFiles] = useState([]), [busy, setBusy] = useState(false), [ov, setOv] = useState(false), [add, setAdd] = useState(null), [addTx, setAddTx] = useState(""), [view, setView] = useState(""), [bot, setBot] = useState(null), [tok, setTok] = useState(""), [bm, setBm] = useState(""), fi = useRef(null), [nt, setNt] = useState(""), [mod, setMod] = useState(null), [mt, setMt] = useState(""), [mm, setMm] = useState(""), [bc, setBc] = useState(null), [bf, setBf] = useState({ id: "", hash: "", phone: "", code: "", pw: "", tok: "" }), [bmsg, setBmsg] = useState(""), [uid2, setUid2] = useState("");
  const reload = () => fetch("/api/data", { cache: "no-store" }).then(r => r.json()).then(setD);
  useEffect(() => { api("/api/admin/act", null, "GET").then(j => { setAuth(!!j.ok); if (j.ok) reload(); }); }, []);
  useEffect(() => { if (auth && tab === "bot") api("/api/admin/bot", null, "GET").then(setBot); if (auth && tab === "ch") api("/api/admin/mod", null, "GET").then(setMod); if (auth && tab === "bc") api("/api/admin/bc", null, "GET").then(setBc); }, [auth, tab]);
  const login = async () => { setErr(""); const j = await api("/api/admin/login", { password: pw }); if (j.ok) { setAuth(true); setPw(""); reload(); } else setErr("পাসওয়ার্ড ঠিক নয়"); };
  const act = async b => { const j = await api("/api/admin/act", b); if (j.status === 401) setAuth(false); else if (!j.ok) alert(j.error || "ব্যর্থ হয়েছে"); await reload(); return j; };
  if (auth === null) return <div className="ah" />;
  if (!auth) return <div className="ah"><div className="login"><div className="cd"><h1 style={{ marginBottom: 18 }}>ahad</h1><input type="password" inputMode="numeric" autoFocus placeholder="পাসওয়ার্ড" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} /><button className="btn" style={{ width: "100%" }} onClick={login}>ঢোকো</button>{err && <p className="msg err">{err}</p>}</div></div></div>;
  const books = d ? [...d.books].sort(cmp) : [], chs = d ? d.chapters.filter(c => c.bookId === bk).sort(cmp) : [], secs = d ? d.sections.filter(s => s.chapterId === ch).sort(cmp) : [];
  const submitQuick = async () => { if (!qn.trim() || !quick) return; const parent = quick === "chapter" ? bk : quick === "section" ? ch : ""; const j = await act({ op: "add", type: quick, parent, names: qn }); if (j.ids?.length) { const id = j.ids[0]; if (quick === "book") { setBk(id); setCh(""); setSc(""); } if (quick === "chapter") { setCh(id); setSc(""); } if (quick === "section") setSc(id); } setQuick(null); setQn(""); };
  const upd = (i, p) => setFiles(a => a.map((x, j) => j === i ? { ...x, ...p } : x));
  const one = async (it, i, stamp) => {
    const f = it.f, ext = (f.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    upd(i, { st: "প্রস্তুত", p: 0 }); const oid = hex(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()));
    const init = await api("/api/admin/upload", { op: "init", chapterId: ch, sectionId: sc, ext, size: f.size, oid, stamp: stamp + i });
    if (!init.path) throw new Error(init.error || "init");
    if (init.put) {
      upd(i, { st: "আপলোড হচ্ছে" });
      try { await put(init.put.href, init.put.header, f, p => upd(i, { p })); }
      catch (e) { if (f.size > 4.4e6) throw new Error("ব্রাউজার থেকে সরাসরি আপলোড আটকেছে"); const r = await fetch("/api/admin/upload?path=" + encodeURIComponent(init.path), { method: "PUT", body: f }); if (!r.ok) throw new Error("আপলোড ব্যর্থ"); return; }
    }
    const c = await api("/api/admin/upload", { op: "commit", path: init.path, oid, size: f.size, verify: init.verify }); if (!c.ok) throw new Error(c.error || "commit");
  };
  const run = async () => { setBusy(true); const stamp = Date.now(), q = [...files]; let n = 0;
    const w = async () => { while (n < q.length) { const i = n++; if (q[i].st === "শেষ") continue; try { await one(q[i], i, stamp); upd(i, { st: "শেষ", p: 1 }); } catch (e) { upd(i, { st: "ভুল", err: e.message }); } } };
    await Promise.all([w(), w()]); setBusy(false); reload(); };
  const pick = list => { const arr = [...list].filter(f => /^(image|video)\//.test(f.type) || /\.(jpe?g|png|webp|gif|mp4|m4v|webm|mov)$/i.test(f.name)).map(f => ({ f, st: "অপেক্ষা", p: 0 })); setFiles(a => [...a, ...arr]); };
  const ren = (type, x) => { const n = prompt("নতুন নাম", x.name); if (n && n.trim() && n !== x.name) act({ op: "rename", type, id: x.id, name: n }); };
  const del = (type, x, note) => { if (confirm(`"${x.name}" মুছবে? ${note}`)) act({ op: "delete", type, id: x.id }); };
  const cnt = id => d.images.filter(i => i.chapterId === id).length;
  const submitAdd = async () => { if (!addTx.trim()) return; await act({ op: "add", type: add.type, parent: add.parent, names: addTx }); setAdd(null); setAddTx(""); };
  const refMod = () => api("/api/admin/mod", null, "GET").then(setMod);
  const modAct = async (b, msg) => { setMm("…"); const j = await api("/api/admin/mod", b); setMm(j.ok ? (msg || "হয়েছে") : (j.error || "ব্যর্থ")); refMod(); return j; };
  const refBc = () => api("/api/admin/bc", null, "GET").then(setBc);
  const bcAct = async (b, ok) => { setBmsg("…"); const j = await api("/api/admin/bc", b); setBmsg(j.ok ? (ok || "") : (j.error || "ব্যর্থ")); await refBc(); return j; };
  const sf = (k, v) => setBf(o => ({ ...o, [k]: v }));
  const refBots = () => api("/api/admin/bot", null, "GET").then(setBot);
  const saveTok = async () => { setBm("…"); const j = await api("/api/admin/bot", { action: "token", token: tok }); setBm(j.ok ? "মূল বটের token আপডেট হয়েছে" : (j.error || "ব্যর্থ")); if (j.ok) { setTok(""); refBots(); } };
  const addBot = async () => { setBm("…"); const j = await api("/api/admin/bot", { action: "add", token: nt }); setBm(j.ok ? "নতুন বট যোগ হয়েছে ও চালু" : (j.error || "ব্যর্থ")); if (j.ok) { setNt(""); refBots(); } };
  const rmBot = async b => { if (!confirm(`@${b.username || b.id} বটটা সরাবে?`)) return; await api("/api/admin/bot", { action: "remove", id: b.id }); refBots(); };
  const syncHook = async () => { setBm("…"); const j = await api("/api/admin/bot", { action: "sync" }); setBm(j.ok ? "সব Webhook ঠিক করা হয়েছে" : (j.error || "ব্যর্থ")); refBots(); };
  const Add = ({ type, parent, label }) => add && add.type === type && add.parent === parent ? <div style={{ margin: "8px 0" }}><textarea rows={3} autoFocus placeholder={"প্রতি লাইনে একটা নাম\n3 - মরিচ\n6 - বেগুন"} value={addTx} onChange={e => setAddTx(e.target.value)} /><div className="row"><button className="btn" onClick={submitAdd}>যোগ করো</button><button className="gh" onClick={() => setAdd(null)}>বাদ</button></div></div> : <button className="gh" onClick={() => { setAdd({ type, parent }); setAddTx(""); }}>+ {label}</button>;
  return <div className="ah"><div className="in">
    <div className="top"><h1>ahad</h1><button className="gh" onClick={async () => { await api("/api/admin/login", null, "DELETE"); setAuth(false); }}>বের হও</button></div>
    <div className="tabs">{[["up", "আপলোড"], ["lib", "লাইব্রেরি"], ["bot", "বট"], ["ch", "চ্যানেল"], ["bc", "ব্রডকাস্ট"]].map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
    {!d ? <p className="msg">লোড হচ্ছে…</p> : tab === "up" ? <>
      <div className="cd">
        <label>বই</label><select value={bk} onChange={e => { setBk(e.target.value); setCh(""); setSc(""); }}><option value="">— বেছে নাও —</option>{books.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <label>অধ্যায়</label><select value={ch} disabled={!bk} onChange={e => { setCh(e.target.value); setSc(""); }}><option value="">— বেছে নাও —</option>{chs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <label>বিভাগ (ঐচ্ছিক)</label><select value={sc} disabled={!ch} onChange={e => setSc(e.target.value)}><option value="">অধ্যায়ে সরাসরি</option>{secs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        {quick ? <div><input type="text" autoFocus placeholder={{ book: "নতুন বইয়ের নাম", chapter: "যেমন: 3 - মরিচ", section: "বিভাগের নাম" }[quick]} value={qn} onChange={e => setQn(e.target.value)} onKeyDown={e => e.key === "Enter" && submitQuick()} /><div className="row"><button className="btn" onClick={submitQuick}>যোগ করো</button><button className="gh" onClick={() => setQuick(null)}>বাদ</button></div></div>
          : <div className="row"><button className="gh" onClick={() => setQuick("book")}>+ বই</button><button className="gh" disabled={!bk} onClick={() => setQuick("chapter")}>+ অধ্যায়</button><button className="gh" disabled={!ch} onClick={() => setQuick("section")}>+ বিভাগ</button></div>}
      </div>
      <div className="cd">
        <div className={"drop" + (ov ? " ov" : "")} onClick={() => fi.current.click()} onDragOver={e => { e.preventDefault(); setOv(true); }} onDragLeave={() => setOv(false)} onDrop={e => { e.preventDefault(); setOv(false); pick(e.dataTransfer.files); }}>ছবি বা ভিডিও বেছে নাও<br /><small>অথবা এখানে টেনে আনো</small></div>
        <input ref={fi} type="file" multiple accept="image/*,video/*" hidden onChange={e => { pick(e.target.files); e.target.value = ""; }} />
        {files.length > 0 && <div style={{ marginTop: 10 }}>{files.map((x, i) => <div className="it" key={i}><span className="n">{x.f.name}</span><small>{sz(x.f.size)}</small>{x.st === "আপলোড হচ্ছে" ? <div className="bar"><i style={{ width: x.p * 100 + "%" }} /></div> : <small className={x.st === "ভুল" ? "err" : ""} title={x.err}>{x.st === "ভুল" ? "ভুল: " + (x.err || "") : x.st}</small>}{!busy && x.st !== "শেষ" && <button className="gh" onClick={() => setFiles(a => a.filter((_, j) => j !== i))}>✕</button>}</div>)}</div>}
        <div className="row" style={{ marginTop: 14 }}><button className="btn" disabled={busy || !ch || !files.some(x => x.st !== "শেষ")} onClick={run}>{busy ? "আপলোড হচ্ছে…" : `আপলোড (${files.filter(x => x.st !== "শেষ").length})`}</button>{files.some(x => x.st === "শেষ") && !busy && <button className="gh" onClick={() => setFiles(a => a.filter(x => x.st !== "শেষ"))}>শেষগুলো সরাও</button>}<span className="sp" /></div>
        {!ch && <p className="msg">আগে বই ও অধ্যায় বেছে নাও।</p>}
      </div></> : tab === "lib" ? <>
      <div className="cd"><Add type="book" parent="" label="নতুন বই" /></div>
      {books.map(b => <div className="cd" key={b.id}><div className="row"><b className="sp">{b.name}</b><button className="gh" onClick={() => ren("book", b)}>নাম</button><button className="gh rd" onClick={() => del("book", b, "সব অধ্যায় ও ছবি মুছে যাবে।")}>মোছো</button></div>
        {d.chapters.filter(c => c.bookId === b.id).sort(cmp).map(c => <div className="ch" key={c.id}><div className="row"><span className="sp">{c.name} <small style={{ color: "var(--m)" }}>· {cnt(c.id)}</small></span><button className="gh" onClick={() => setView(view === c.id ? "" : c.id)}>{view === c.id ? "বন্ধ" : "ফাইল"}</button><button className="gh" onClick={() => ren("chapter", c)}>নাম</button><button className="gh rd" onClick={() => del("chapter", c, "ভেতরের সব ছবি মুছে যাবে।")}>মোছো</button></div>
          {d.sections.filter(s => s.chapterId === c.id).sort(cmp).map(s => <div className="ch sc" key={s.id}><div className="row"><span className="sp">{s.name}</span><button className="gh" onClick={() => ren("section", s)}>নাম</button><button className="gh rd" onClick={() => del("section", s, "ওই বিভাগের ছবি মুছে যাবে।")}>মোছো</button></div></div>)}
          <div style={{ marginTop: 6 }}><Add type="section" parent={c.id} label="বিভাগ" /></div>
          {view === c.id && <div className="gr">{d.images.filter(i => i.chapterId === c.id).map(i => <div key={i.id}>{i.type === "video" ? <video src={src(i.path)} muted preload="metadata" /> : <img src={src(i.path)} loading="lazy" alt="" />}<button onClick={() => confirm("মুছবে?") && act({ op: "deleteMedia", path: i.path })}>মোছো</button></div>)}</div>}
        </div>)}
        <div style={{ marginTop: 10 }}><Add type="chapter" parent={b.id} label="অধ্যায়" /></div></div>)}
    </> : tab === "bot" ? <>
      <div className="cd"><h2 style={{ marginTop: 0 }}>বট সমূহ</h2>{!bot ? <p className="msg">লোড হচ্ছে…</p> : <>{(bot.bots || []).map(b => <div className="it" key={b.id}><span className="n"><b>{b.username ? "@" + b.username : "Token কাজ করছে না"}</b>{b.main && <small> · মূল</small>}</span><small className={b.webhook ? "" : "err"}>{b.webhook ? "চালু" : "বন্ধ"}</small>{!b.main && <button className="gh rd" onClick={() => rmBot(b)}>সরাও</button>}</div>)}{(bot.bots || []).filter(b => b.lastError).map(b => <p className="msg err" key={b.id}>@{b.username}: {b.lastError}</p>)}<div className="row" style={{ marginTop: 12 }}><button className="gh" onClick={syncHook}>সব Webhook ঠিক করো</button></div></>}{bm && <p className="msg">{bm}</p>}</div>
      <div className="cd"><h2 style={{ marginTop: 0 }}>নতুন বট যোগ করো</h2><input type="password" placeholder="BotFather থেকে পাওয়া token" value={nt} onChange={e => setNt(e.target.value)} autoComplete="off" /><button className="btn" disabled={!nt.trim()} onClick={addBot}>বট যোগ করো</button></div>
      <div className="cd"><h2 style={{ marginTop: 0 }}>মূল বটের token বদলাও</h2><input type="password" placeholder="নতুন token" value={tok} onChange={e => setTok(e.target.value)} autoComplete="off" /><button className="btn" disabled={!tok.trim()} onClick={saveTok}>সেভ করো</button></div>
    </> : tab === "ch" ? <>
      <div className="cd"><h2 style={{ marginTop: 0 }}>চ্যানেল ম্যানেজার বট</h2>{!mod ? <p className="msg">লোড হচ্ছে…</p> : !mod.configured ? <p className="msg">এখনও কোনো বট নেই। BotFather থেকে নতুন একটা বট বানিয়ে নিচে token দাও।</p> : <>
        <div className="it"><span className="n"><b>{mod.username ? "@" + mod.username : "Token কাজ করছে না"}</b></span><small className={mod.webhook ? "" : "err"}>{mod.webhook ? "চালু" : "বন্ধ"}</small></div>
        <div className="it"><span className="n">মালিক</span><small>{mod.owner ? "ঠিক করা আছে" : "এখনও কেউ নেই"}</small>{mod.owner && <button className="gh" onClick={() => confirm("মালিক সরাবে?") && modAct({ action: "resetOwner" }, "মালিক সরানো হয়েছে")}>রিসেট</button>}</div>
        {!mod.owner && <div className="cd" style={{ background: "#000", marginTop: 12 }}><label>বটকে Telegram-এ এই লেখাটা পাঠাও (শুধু তুমি জানবে)</label><b style={{ fontSize: 18, letterSpacing: ".05em" }}>/claim {mod.claim}</b></div>}
        <h2>চ্যানেল</h2>{(mod.channels || []).length ? mod.channels.map(c => <div className="it" key={c.id}><span className="n">{c.title}{c.username ? " · @" + c.username : ""}</span>{mod.active === c.id && <small>সক্রিয়</small>}<button className="gh rd" onClick={() => modAct({ action: "dropChannel", id: c.id }, "সরানো হয়েছে")}>সরাও</button></div>) : <p className="msg">কোনো চ্যানেল নেই। বটে /setchannel @username লেখো, অথবা চ্যানেলের পোস্ট ফরোয়ার্ড করো।</p>}
        <div className="row" style={{ marginTop: 12 }}><button className="gh" onClick={() => modAct({ action: "sync" }, "Webhook ঠিক করা হয়েছে")}>Webhook ঠিক করো</button><span className="sp" /><small className="msg">{mod.bans} টি ব্যান লগ</small></div></>}{mm && <p className="msg">{mm}</p>}</div>
      <div className="cd"><h2 style={{ marginTop: 0 }}>{mod?.configured ? "Token বদলাও" : "বটের Token"}</h2><input type="password" placeholder="BotFather থেকে পাওয়া token" value={mt} onChange={e => setMt(e.target.value)} autoComplete="off" /><button className="btn" disabled={!mt.trim()} onClick={async () => { const j = await modAct({ action: "token", token: mt }, "বট চালু হয়েছে"); if (j.ok) setMt(""); }}>সেভ করো</button></div>
    </> : tab === "bc" ? <>
      <div className="cd"><h2 style={{ marginTop: 0 }}>Telegram অ্যাকাউন্ট লগইন</h2>{!bc ? <p className="msg">লোড হচ্ছে…</p> : bc.step === "done" ? <>
        <div className="it"><span className="n"><b>{bc.me?.name || "লগইন আছে"}</b>{bc.me?.username ? " · @" + bc.me.username : ""}</span><small>লগইন আছে</small></div>
        <div className="row" style={{ marginTop: 10 }}><button className="gh rd" onClick={() => confirm("লগআউট করবে?") && bcAct({ action: "logout" }, "লগআউট হয়েছে")}>লগআউট</button></div></> : <>
        {bc.step === "none" && <><p className="msg">এটা বটের ভেতরেও করা যায় (/start → 🔑 লগইন করো)। চাইলে এখান থেকেও পারো।</p>
          <label>api_id</label><input type="text" inputMode="numeric" value={bf.id || bc.apiId} onChange={e => sf("id", e.target.value)} />
          <label>api_hash</label><input type="password" autoComplete="off" placeholder={bc.api ? "সেভ করা আছে (বদলাতে নতুনটা লেখো)" : ""} value={bf.hash} onChange={e => sf("hash", e.target.value)} />
          <label>ফোন নম্বর (দেশ কোডসহ, যেমন +88017XXXXXXXX)</label><input type="text" inputMode="tel" value={bf.phone} onChange={e => sf("phone", e.target.value)} />
          <button className="btn" disabled={!bf.phone.trim() || !(bf.id || bc.apiId) || !(bf.hash || bc.api)} onClick={async () => { if (bf.id || bf.hash) { const r = await api("/api/admin/bc", { action: "api", id: bf.id || bc.apiId, hash: bf.hash }); if (!r.ok) return setBmsg(r.error || "ব্যর্থ"); } bcAct({ action: "sendCode", phone: bf.phone }, "কোড পাঠানো হয়েছে, Telegram অ্যাপ দেখো"); }}>কোড পাঠাও</button></>}
        {bc.step === "code" && <><p className="msg">Telegram অ্যাপে (SMS-এ নয়) আসা কোডটা লেখো।</p><input type="text" inputMode="numeric" autoFocus placeholder="কোড" value={bf.code} onChange={e => sf("code", e.target.value)} /><div className="row"><button className="btn" disabled={!bf.code.trim()} onClick={async () => { const j = await bcAct({ action: "verify", code: bf.code }, "লগইন হয়েছে"); if (j.ok && !j.need2fa) sf("code", ""); }}>লগইন করো</button><button className="gh" onClick={() => bcAct({ action: "cancelLogin" })}>বাদ</button></div></>}
        {bc.step === "2fa" && <><p className="msg">তোমার অ্যাকাউন্টে 2-step পাসওয়ার্ড আছে, সেটা লেখো।</p><input type="password" autoFocus autoComplete="off" value={bf.pw} onChange={e => sf("pw", e.target.value)} /><div className="row"><button className="btn" disabled={!bf.pw} onClick={async () => { const j = await bcAct({ action: "verify", password: bf.pw }, "লগইন হয়েছে"); if (j.ok) sf("pw", ""); }}>নিশ্চিত করো</button><button className="gh" onClick={() => bcAct({ action: "cancelLogin" })}>বাদ</button></div></>}</>}{bmsg && <p className="msg">{bmsg}</p>}</div>
      <div className="cd"><h2 style={{ marginTop: 0 }}>ব্রডকাস্ট বট</h2>{bc && <>
        <div className="it"><span className="n"><b>{bc.bot ? "@" + bc.bot : "Token কাজ করছে না"}</b></span><small className={bc.hook ? "" : "err"}>{bc.hook ? "চালু" : "বন্ধ"}</small></div>
        <div className="it"><span className="n">মালিক</span><small>{bc.owner ? "ঠিক করা আছে" : "এখনও কেউ নেই"}</small>{bc.owner && <button className="gh" onClick={() => confirm("মালিক সরাবে?") && bcAct({ action: "resetOwner" }, "সরানো হয়েছে")}>রিসেট</button>}</div>
        <div className="it"><span className="n">সেভ করা</span><small>{bc.posts}টি পোস্ট · {bc.targets}টি চ্যাট</small></div>
        <h2>ব্যবহারের অনুমতি পাওয়া ইউজার</h2>{(bc.users || []).length ? bc.users.map(x => <div className="it" key={x.id}><span className="n">{x.name || "—"} <small>{x.id}</small></span><button className="gh rd" onClick={() => confirm("সরাবে? তার সব ডেটা মুছে যাবে।") && bcAct({ action: "removeUser", id: x.id }, "সরানো হয়েছে")}>সরাও</button></div>) : <p className="msg">কেউ নেই। নিচে তার Telegram user ID দিলে সে বটে নিজের অ্যাকাউন্টে লগইন করে আলাদাভাবে ব্যবহার করতে পারবে।</p>}
        <div className="row"><input type="text" inputMode="numeric" placeholder="user ID (যেমন 123456789)" value={uid2} onChange={e => setUid2(e.target.value)} style={{ flex: 1, marginBottom: 0 }} /><button className="btn" disabled={!uid2.trim()} onClick={async () => { const j = await bcAct({ action: "addUser", id: uid2.trim() }, "যোগ হয়েছে"); if (j.ok) setUid2(""); }}>যোগ</button></div>
        {!bc.owner && <p className="msg">বটে গিয়ে /start চাপলেই তুমি মালিক হবে।</p>}
        <div className="row" style={{ marginTop: 12 }}><button className="gh" onClick={() => bcAct({ action: "sync" }, "Webhook ঠিক করা হয়েছে")}>Webhook ঠিক করো</button></div></>}
      </div>
    </> : null}
  </div></div>;
}
