"use client";
import { useEffect, useRef, useState } from "react";
const TH = [["paper", "Paper", "#f4efe4"], ["gray", "Gray", "#e9ecee"], ["sepia", "Sepia", "#ecdfc2"], ["night", "Night", "#17181a"]];
const COV = ["#5b7a64", "#8a6a4f", "#566a85", "#7a5c6e", "#6b6f4a", "#4f7378"];
const P = { back: "M15 18l-6-6 6-6", menu: "M4 6h16M4 12h16M4 18h16", close: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14", minus: "M5 12h14", down: "M12 4v12m0 0l-5-5m5 5l5-5M5 20h14", star: "M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z", up: "M6 14l6-6 6 6", search: "M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4-4", home: "M4 11l8-7 8 7M6 10v10h12V10", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", share: "M4 12v7h16v-7M12 3v12M8 7l4-4 4 4", print: "M7 9V3h10v6M7 17H4v-6h16v6h-3M7 14h10v7H7z", play: "M7 4l13 8-13 8z", book: "M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11", right: "M9 6l6 6-6 6" };
const Ic = ({ d, s = 22, on }) => <svg width={s} height={s} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const ext = p => p.split(".").pop();
const src = p => "/api/img?p=" + encodeURIComponent(p);
const nk = s => { const m = s.replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).match(/^\s*(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : Infinity; };
const cmp = (x, y) => (nk(x.name) - nk(y.name)) || x.name.localeCompare(y.name, "bn", { numeric: true });
const sp = (name, i) => { const m = name.match(/^\s*([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*[-–—:.)]*\s*(\S.*)$/); return m ? [m[1], m[2]] : ["•", name]; };
const dl = async (path, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(await (await fetch(src(path))).blob()); a.download = name; a.click(); };
const ls = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const flatOf = (d, cid) => { const all = d.images.filter(i => i.chapterId === cid); return [{ t: null, sid: null, imgs: all.filter(i => !i.sectionId) }, ...d.sections.filter(s => s.chapterId === cid).sort(cmp).map(s => ({ t: s.name, sid: s.id, imgs: all.filter(i => i.sectionId === s.id) }))].filter(g => g.imgs.length); };
const hue = id => COV[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % COV.length];

function Drawer({ d, k, id, go, close, bm, last, acts, th, setTh }) {
  const curBook = k === "b" ? id : k === "c" ? d.chapters.find(c => c.id === id)?.bookId : null;
  const [q, setQ] = useState(""), [open, setOpen] = useState(curBook), ql = q.trim().toLowerCase(), has = n => n.toLowerCase().includes(ql);
  const bn = i => d.books.find(b => b.id === i)?.name, cn = i => d.chapters.find(c => c.id === i)?.name;
  const Row = ({ ic, l, s, on, fn, sub }) => <button className={"di" + (on ? " on" : "") + (sub ? " sub" : "")} onClick={fn}>{ic && <Ic d={ic} s={20} on={on && ic === P.star} />}<span className="t"><span>{l}</span>{s && <small>{s}</small>}</span></button>;
  const nav = (x, i) => <Row key={i} ic={x.ic} l={x.l} s={x.s} on={x.on} fn={() => { go(x.k); close(); }} />;
  useEffect(() => { const e = ev => ev.key === "Escape" && close(); addEventListener("keydown", e); return () => removeEventListener("keydown", e); });
  const res = ql ? [...d.books.filter(b => has(b.name)).map(b => ({ k: "b/" + b.id, l: b.name, ic: P.book })), ...d.chapters.filter(c => has(c.name)).map(c => ({ k: "c/" + c.id, l: c.name, s: bn(c.bookId), ic: P.right })), ...d.sections.filter(s => has(s.name)).map(s => ({ k: `c/${s.chapterId}/s${s.id}`, l: s.name, s: cn(s.chapterId), ic: P.right }))] : null;
  const bms = bm.map(b => { const [t, a, c] = b.split(":"); if (t === "c") return d.chapters.some(x => x.id === a) ? { k: "c/" + a, l: cn(a), s: bn(d.chapters.find(x => x.id === a).bookId), ic: P.star } : null; const n = flatOf(d, c).flatMap(g => g.imgs).findIndex(i => i.id === a); return n < 0 ? null : { k: `c/${c}/z${n}`, l: `পৃষ্ঠা ${n + 1}`, s: cn(c), ic: P.star }; }).filter(Boolean);
  return <><div className="bd" onClick={close} /><div className="dr">
    <div className="hd"><span>মেনু</span><button className="ib2" onClick={close} aria-label="বন্ধ"><Ic d={P.close} /></button></div>
    <input className="srch" autoFocus placeholder="বই, অধ্যায় বা বিভাগ খোঁজো…" value={q} onChange={e => setQ(e.target.value)} />
    {res ? (res.length ? res.map(nav) : <div className="empty">কিছু পাওয়া যায়নি</div>) : <>
      {acts.length > 0 && <><h3>এই অধ্যায়</h3>{acts.map((a, i) => <Row key={i} ic={a.i} l={a.l} on={a.on} fn={() => { a.fn(); close(); }} />)}</>}
      <h3>যাও</h3>
      <Row ic={P.home} l="হোম" fn={() => { go(""); close(); }} />
      {last && cn(last) && nav({ k: "c/" + last, l: "চালিয়ে যাও", s: cn(last), ic: P.play }, "l")}
      {bms.length > 0 && <><h3>বুকমার্ক</h3>{bms.map(nav)}</>}
      <h3>সব বই</h3>
      {[...d.books].sort(cmp).map(b => <div key={b.id}>
        <Row ic={P.book} l={b.name} on={curBook === b.id} fn={() => setOpen(open === b.id ? null : b.id)} />
        {open === b.id && <>{nav({ k: "b/" + b.id, l: "সূচিপত্র" }, "t")}{[...d.chapters.filter(c => c.bookId === b.id)].sort(cmp).map(c => <Row key={c.id} sub l={c.name} on={k === "c" && id === c.id} fn={() => { go("c/" + c.id); close(); }} />)}</>}
      </div>)}
    </>}
    <h3>থিম</h3><div className="th">{TH.map(([v, l, c]) => <button key={v} className={th === v ? "on" : ""} onClick={() => setTh(v)}><i style={{ background: c }} />{l}</button>)}</div>
  </div></>;
}

function Lightbox({ imgs, i, go, close, marked, mark }) {
  const [z, setZ] = useState(1), trk = useRef(null), last = useRef(0), busy = useRef(0);
  const to = (n, smooth) => { const el = trk.current; if (el && n >= 0 && n < imgs.length) el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "auto" }); };
  useEffect(() => { to(i, false); setZ(1); }, [i]);
  useEffect(() => {
    const k = e => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") to(i + 1, true); if (e.key === "ArrowLeft") to(i - 1, true); };
    addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; };
  });
  const onScroll = e => { clearTimeout(busy.current); const el = e.currentTarget; busy.current = setTimeout(() => { const n = Math.round(el.scrollLeft / el.clientWidth); if (n !== i) go(n); }, 90); };
  const tap = () => { const n = Date.now(); if (n - last.current < 300) setZ(z > 1 ? 1 : 2.5); last.current = n; };
  return <div className="lb">
    <div className="top"><b>{i + 1} / {imgs.length}</b><span style={{ display: "flex", gap: 8 }}><button onClick={() => setZ(Math.max(1, z - .75))} aria-label="ছোট"><Ic d={P.minus} /></button><button onClick={() => setZ(Math.min(5, z + .75))} aria-label="বড়"><Ic d={P.plus} /></button><button onClick={() => mark(imgs[i].id)} aria-label="বুকমার্ক"><Ic d={P.star} on={marked(imgs[i].id)} /></button><button onClick={() => dl(imgs[i].path, `${i + 1}.${ext(imgs[i].path)}`)} aria-label="ডাউনলোড"><Ic d={P.down} /></button><button onClick={close} aria-label="বন্ধ"><Ic d={P.close} /></button></span></div>
    <div className="trk" ref={trk} onScroll={onScroll} style={{ overflowX: z > 1 ? "hidden" : "auto" }}>
      {imgs.map((m, n) => <div className="sl" key={m.id} style={n === i && z > 1 ? { overflow: "auto", overscrollBehavior: "contain" } : { overflow: "hidden" }}>{Math.abs(n - i) <= 1 && (m.type === "video" ? <video src={src(m.path)} controls playsInline preload="metadata" /> : <img src={src(m.path)} alt="" draggable={false} onClick={n === i ? tap : undefined} className={n === i && z > 1 ? "z" : ""} style={n === i && z > 1 ? { width: z * 100 + "%" } : null} />)}</div>)}
    </div>
    <div className="bot"><button disabled={i === 0} onClick={() => to(i - 1, true)} aria-label="আগে"><Ic d={P.back} /></button><input type="range" min={0} max={imgs.length - 1} value={i} onChange={e => to(+e.target.value, false)} aria-label="পৃষ্ঠা" /><button disabled={i === imgs.length - 1} onClick={() => to(i + 1, true)} aria-label="পরে"><Ic d={P.right} /></button></div>
  </div>;
}

export default function Page() {
  const [d, setD] = useState(null), [h, setH] = useState(""), [th, setThS] = useState("paper"), [q, setQ] = useState(""), [grid, setGrid] = useState(false), [pg, setPg] = useState(0), [top, setTop] = useState(false), [st, setSt] = useState(false), [dr, setDr] = useState(false), [bm, setBm] = useState([]), [pos, setPos] = useState({}), [last, setLast] = useState(null), [cur, setCur] = useState(0), prev = useRef(null), opened = useRef(false);
  const [k, id, zq] = h.split("/");
  useEffect(() => {
    const t = localStorage.getItem("th"); if (t) { setThS(t); document.documentElement.dataset.theme = t; }
    setBm(ls("bm", [])); setPos(ls("pos", {})); setLast(ls("last", null));
    fetch("/api/data").then(r => r.json()).then(setD);
    const f = () => { const hh = location.hash.replace(/^#\/?/, ""); setH(hh); const r = hh.split("/").slice(0, 2).join("/"); if (r !== prev.current) { prev.current = r; scrollTo(0, 0); setQ(""); setCur(0); } };
    const sc = () => { const m = document.documentElement.scrollHeight - innerHeight; setPg(m > 0 ? scrollY / m * 100 : 0); setTop(scrollY > 500); setSt(scrollY > 120); };
    f(); addEventListener("hashchange", f); addEventListener("scroll", sc, { passive: true });
    return () => { removeEventListener("hashchange", f); removeEventListener("scroll", sc); };
  }, []);
  const toggleBm = key => { const n = bm.includes(key) ? bm.filter(x => x !== key) : [...bm, key]; setBm(n); lset("bm", n); };
  const savePos = (c, n) => { const o = { ...pos, [c]: n }; setPos(o); lset("pos", o); };
  useEffect(() => { if (k === "c" && id) { setLast(id); lset("last", id); } }, [k, id]);
  useEffect(() => { if (d && zq && zq[0] === "s") setTimeout(() => document.getElementById("sec" + zq.slice(1))?.scrollIntoView({ behavior: "smooth" }), 250); }, [d, h]);
  useEffect(() => { const e = ev => { if (ev.key === "/" && !/INPUT|TEXTAREA/.test(ev.target.tagName)) { ev.preventDefault(); setDr(true); } }; addEventListener("keydown", e); return () => removeEventListener("keydown", e); }, []);
  useEffect(() => {
    if (!d || k !== "c") return; const els = document.querySelectorAll(".sheet[data-n]"); if (!els.length) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setCur(+e.target.dataset.n + 1)), { rootMargin: "-45% 0px -45% 0px" });
    els.forEach(e => io.observe(e)); return () => io.disconnect();
  }, [d, k, id, grid]);
  const setTh = n => { setThS(n); document.documentElement.dataset.theme = n; lset("th", n); };
  const go = x => { location.hash = "/" + x; };
  const lb = k === "c" && zq && zq[0] === "z" ? +zq.slice(1) : null;
  const ld = el => el && el.complete && el.classList.add("ld");
  let body, parent = null, hero = null, lbEl = null, acts = [], title = "AgriNotes", total = 0, starId = null;
  if (!d) body = <div>{[0, 1, 2].map(n => <div className="sk" key={n} />)}</div>;
  else if (k === "c") {
    const c = d.chapters.find(x => x.id === id), b = c && d.books.find(x => x.id === c.bookId);
    if (b) parent = "b/" + b.id;
    if (c) { title = c.name; starId = "c:" + id; }
    const all = d.images.filter(i => i.chapterId === id), groups = flatOf(d, id), flat = groups.flatMap(g => g.imgs); total = flat.length; let off = 0;
    const sib = d.chapters.filter(x => x.bookId === c?.bookId).sort(cmp), si = sib.findIndex(x => x.id === id);
    const share = () => { const u = location.origin + "/#/c/" + id; navigator.share ? navigator.share({ url: u, title: c.name }).catch(() => {}) : navigator.clipboard?.writeText(u); };
    const closeLb = () => { if (opened.current) { opened.current = false; history.back(); } else location.replace("#/c/" + id); };
    const openAt = n => { opened.current = true; location.hash = `/c/${id}/z${n}`; };
    lbEl = lb !== null && flat[lb] && <Lightbox imgs={flat} i={lb} go={n => { savePos(id, n); location.replace(`#/c/${id}/z${n}`); }} close={closeLb} marked={m => bm.includes(`i:${m}:${id}`)} mark={m => toggleBm(`i:${m}:${id}`)} />;
    if (c) acts = [{ l: bm.includes("c:" + id) ? "বুকমার্ক সরাও" : "বুকমার্ক করো", i: P.star, on: bm.includes("c:" + id), fn: () => toggleBm("c:" + id) }, { l: grid ? "পড়ার মোড" : "গ্রিড ভিউ", i: P.grid, fn: () => setGrid(!grid) }, { l: "লিংক শেয়ার", i: P.share, fn: share }, { l: "PDF হিসেবে সেভ", i: P.print, fn: () => setTimeout(() => print(), 350) }];
    hero = c && <div className="hero"><span className="k">{b?.name}</span><h1>{c.name}</h1><p>{all.length}টি পৃষ্ঠা</p></div>;
    body = !c ? <div className="empty">পাওয়া যায়নি</div> : <>
      {groups.filter(g => g.t).length > 0 && <div className="chips">{groups.filter(g => g.t).map((g, n) => <button key={n} onClick={() => document.getElementById("sec" + g.sid)?.scrollIntoView({ behavior: "smooth" })}>{g.t}</button>)}</div>}
      {groups.length ? <div className={grid ? "" : "pages"}>{groups.map((g, gi) => { const base = off; off += g.imgs.length; return <section key={gi} id={"sec" + (g.sid || "x")}>{g.t && <h2 className="sec">{g.t}</h2>}<div className={grid ? "grid" : ""}>{g.imgs.map((i, n) => <div className="sheet" data-n={base + n} key={i.id} style={{ animationDelay: Math.min(n, 8) * 60 + "ms" }}><b>{n + 1}</b>{i.type === "video" ? <video src={src(i.path)} controls playsInline preload="metadata" /> : <img ref={ld} decoding="async" onLoad={e => e.currentTarget.classList.add("ld")} onClick={() => openAt(base + n)} src={src(i.path)} loading="lazy" alt={`${c.name} ${n + 1}`} />}</div>)}</div></section>; })}</div> : <div className="empty">কোনো পৃষ্ঠা নেই</div>}
      <div className="nav2">{si > 0 && <button onClick={() => go("c/" + sib[si - 1].id)}>← {sib[si - 1].name}</button>}{si >= 0 && si < sib.length - 1 && <button onClick={() => go("c/" + sib[si + 1].id)}>{sib[si + 1].name} →</button>}</div>
    </>;
  } else {
    const cur2 = k === "b" ? d.books.find(x => x.id === id) : null;
    if (cur2) { parent = ""; title = cur2.name; }
    const list = (k === "b" ? d.chapters.filter(x => x.bookId === id) : [...d.books]).sort(cmp).filter(x => x.name.toLowerCase().includes(q.toLowerCase()));
    const n = x => k === "b" ? d.images.filter(i => i.chapterId === x.id).length + "টি পৃষ্ঠা" : d.chapters.filter(c => c.bookId === x.id).length + "টি অধ্যায়";
    hero = <div className="hero"><span className="k">{cur2 ? "সূচিপত্র" : "AgriNotes"}</span><h1>{cur2 ? cur2.name : "আমার বইয়ের তাক"}</h1><p>{list.length}টি {cur2 ? "অধ্যায়" : "বই"}</p></div>;
    const lc = !cur2 && !q && last && d.chapters.find(x => x.id === last);
    const search = (d.books.length > 6 || list.length > 8 || q) && <input className="srch" placeholder="খোঁজো…" value={q} onChange={e => setQ(e.target.value)} />;
    body = <>{lc && <button className="cont" onClick={() => go("c/" + last)}><span>চালিয়ে যাও<br /><small style={{ opacity: .85, fontFamily: "sans-serif" }}>{lc.name}</small></span><Ic d={P.right} /></button>}{search}{!list.length ? <div className="empty">{q ? "কিছু পাওয়া যায়নি" : "কিছু নেই"}</div> : k === "b"
      ? list.map((x, i) => { const cnt = d.images.filter(m => m.chapterId === x.id).length; return <button className="toc" key={x.id} style={{ animationDelay: Math.min(i, 12) * 40 + "ms", backgroundImage: pos[x.id] != null ? "linear-gradient(var(--acc),var(--acc))" : "none", backgroundSize: ((pos[x.id] ?? 0) + 1) / Math.max(1, cnt) * 100 + "% 2px", backgroundRepeat: "no-repeat", backgroundPosition: "left bottom" }} onClick={() => go("c/" + x.id)}><b>{sp(x.name, i)[0]}</b><span>{sp(x.name, i)[1]}</span><i /><small>{pos[x.id] != null ? `${pos[x.id] + 1}/${cnt} পড়েছ` : n(x)}</small></button>; })
      : <div className="shelf">{list.map((x, i) => <button className="cover" key={x.id} style={{ background: `linear-gradient(135deg,${hue(x.id)},${hue(x.id)}dd)`, animationDelay: Math.min(i, 12) * 60 + "ms" }} onClick={() => go("b/" + x.id)}><em>{n(x)}</em><strong>{x.name}</strong></button>)}</div>}</>;
  }
  return <><div className="pb" style={{ width: pg + "%" }} />
    <div className="w"><header className={"bar" + (st ? " sh" : "")}>{parent !== null && <button className="ib2" onClick={() => go(parent)} aria-label="ফিরে যাও"><Ic d={P.back} s={24} /></button>}<div className={"bt" + (st || parent !== null ? " show" : "")} style={{ paddingLeft: parent === null ? 10 : 0 }}>{title}</div>{starId && <button className={"ib2" + (bm.includes(starId) ? " on" : "")} onClick={() => toggleBm(starId)} aria-label="বুকমার্ক"><Ic d={P.star} on={bm.includes(starId)} /></button>}<button className="ib2" onClick={() => setDr(true)} aria-label="খোঁজো"><Ic d={P.search} /></button><button className="ib2" onClick={() => setDr(true)} aria-label="মেনু"><Ic d={P.menu} /></button></header>
    {hero}<div className="page" key={k + "/" + id}>{body}</div></div>
    {lbEl}{dr && d && <Drawer d={d} k={k} id={id} go={go} close={() => setDr(false)} bm={bm} last={last} acts={acts} th={th} setTh={setTh} />}
    {k === "c" && total > 0 && cur > 0 && lb === null && !dr && <div className="pill">{cur} / {total}</div>}
    {top && lb === null && <button className="fab" onClick={() => scrollTo({ top: 0, behavior: "smooth" })} aria-label="ওপরে"><Ic d={P.up} /></button>}</>;
}
