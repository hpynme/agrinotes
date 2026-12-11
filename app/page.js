"use client";
import { useEffect, useRef, useState } from "react";
const TH = [["paper", "Paper", "#f6f3ec"], ["gray", "Soft Gray", "#eceef0"], ["sepia", "Sepia", "#efe3c9"], ["night", "Night", "#1c1d1f"]];
const src = p => "/api/img?p=" + encodeURIComponent(p);
const cmp = (x, y) => x.name.localeCompare(y.name, "bn", { numeric: true });
const dl = async (path, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(await (await fetch(src(path))).blob()); a.download = name; a.click(); };

function Lightbox({ imgs, i, setI, close }) {
  const [t, setT] = useState({ s: 1, x: 0, y: 0 }), [dx, setDx] = useState(0), P = useRef(new Map()), S = useRef({}), last = useRef(0);
  const go = d => setI(Math.max(0, Math.min(imgs.length - 1, i + d)));
  const zoom = s => setT(o => ({ s: Math.max(1, Math.min(5, s)), x: s <= 1 ? 0 : o.x, y: s <= 1 ? 0 : o.y }));
  useEffect(() => { setT({ s: 1, x: 0, y: 0 }); setDx(0); }, [i]);
  useEffect(() => {
    const k = e => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; };
  });
  const dist = () => { const [a, b] = [...P.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const down = e => { e.currentTarget.setPointerCapture(e.pointerId); P.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); S.current = { x: e.clientX, y: e.clientY, t, d: P.current.size === 2 ? dist() : 0, mv: 0 }; };
  const move = e => {
    if (!P.current.has(e.pointerId)) return; P.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const s = S.current;
    if (P.current.size === 2 && s.d) { s.mv = 99; setT({ ...s.t, s: Math.max(1, Math.min(5, s.t.s * dist() / s.d)) }); return; }
    const ddx = e.clientX - s.x, ddy = e.clientY - s.y; s.mv = Math.max(s.mv, Math.hypot(ddx, ddy));
    if (s.t.s > 1) setT({ s: s.t.s, x: s.t.x + ddx, y: s.t.y + ddy }); else setDx(ddx);
  };
  const up = e => {
    P.current.delete(e.pointerId); const s = S.current; if (P.current.size) return;
    if (s.t?.s === 1 && Math.abs(dx) > 70) go(dx < 0 ? 1 : -1); setDx(0);
    if (s.mv < 8) { const n = Date.now(); if (n - last.current < 300) zoom(t.s > 1 ? 1 : 2.5); last.current = n; }
  };
  return <div className="lb" onClick={e => e.target === e.currentTarget && close()}>
    <div className="top"><span>{i + 1} / {imgs.length}</span><span style={{ display: "flex", gap: 8 }}><button className="ib" onClick={() => zoom(t.s - 0.5)}>−</button><button className="ib" onClick={() => zoom(t.s + 0.5)}>+</button><button className="ib" onClick={() => dl(imgs[i].path, `${i + 1}.jpg`)}>⬇</button><button className="ib" onClick={close}>✕</button></span></div>
    <div className="st" onWheel={e => zoom(t.s - e.deltaY / 300)} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={src(imgs[i].path)} alt="" draggable={false} style={{ transform: `translate(${t.x + dx}px,${t.y}px) scale(${t.s})`, transition: dx || P.current.size ? "none" : "transform .25s" }} />
    </div>
    <div className="bot"><button disabled={i === 0} onClick={() => go(-1)}>← আগে</button><span style={{ opacity: .6, fontSize: 13 }}>ডাবল-ট্যাপ বা পিঞ্চ করে জুম</span><button disabled={i === imgs.length - 1} onClick={() => go(1)}>পরে →</button></div>
  </div>;
}

export default function Page() {
  const [d, setD] = useState(null), [h, setH] = useState(""), [th, setTh] = useState("paper"), [busy, setBusy] = useState(false), [q, setQ] = useState(""), [grid, setGrid] = useState(false), [lb, setLb] = useState(null), [pg, setPg] = useState(0), [top, setTop] = useState(false);
  useEffect(() => {
    const t = localStorage.getItem("th"); if (t) { setTh(t); document.documentElement.dataset.theme = t; }
    fetch("/api/data").then(r => r.json()).then(setD);
    const f = () => { setH(location.hash.replace(/^#\/?/, "")); setQ(""); setLb(null); scrollTo(0, 0); };
    const sc = () => { const m = document.documentElement.scrollHeight - innerHeight; setPg(m > 0 ? scrollY / m * 100 : 0); setTop(scrollY > 500); };
    const pop = () => setLb(null);
    f(); addEventListener("hashchange", f); addEventListener("scroll", sc, { passive: true }); addEventListener("popstate", pop);
    return () => { removeEventListener("hashchange", f); removeEventListener("scroll", sc); removeEventListener("popstate", pop); };
  }, []);
  const pick = t => { setTh(t); document.documentElement.dataset.theme = t; localStorage.setItem("th", t); };
  const go = x => { location.hash = "/" + x; };
  const openLb = n => { history.pushState({ z: 1 }, ""); setLb(n); };
  const closeLb = () => { if (history.state?.z) history.back(); else setLb(null); };
  const [k, id] = h.split("/");
  const ld = el => el && el.complete && el.classList.add("ld");
  let body, parent = null, title = "AgriNotes";
  if (!d) body = <div>{[0, 1, 2, 3].map(n => <div className="sk" key={n} />)}</div>;
  else if (k === "c") {
    const c = d.chapters.find(x => x.id === id), b = c && d.books.find(x => x.id === c.bookId);
    if (b) { parent = "b/" + b.id; title = b.name; }
    const all = d.images.filter(i => i.chapterId === id);
    const groups = [{ t: null, f: "", imgs: all.filter(i => !i.sectionId) }, ...d.sections.filter(s => s.chapterId === id).sort(cmp).map(s => ({ t: s.name, f: s.name + "/", imgs: all.filter(i => i.sectionId === s.id) }))].filter(g => g.imgs.length);
    const flat = groups.flatMap(g => g.imgs); let off = 0;
    const zip = async () => { setBusy(true); const Z = (await import("jszip")).default, z = new Z();
      for (const g of groups) for (let i = 0; i < g.imgs.length; i++) z.file(`${g.f}${i + 1}.jpg`, await (await fetch(src(g.imgs[i].path))).blob());
      const a = document.createElement("a"); a.href = URL.createObjectURL(await z.generateAsync({ type: "blob" })); a.download = (c?.name || "chapter") + ".zip"; a.click(); setBusy(false); };
    body = !c ? <div className="empty">পাওয়া যায়নি</div> : <>
      <h2>{c.name} <small style={{ color: "var(--mute)", fontSize: 14 }}>· {all.length}টি ছবি</small></h2>
      <div className="bar"><button className="p" disabled={busy || !all.length} onClick={zip}>{busy ? "অপেক্ষা করো…" : "⬇ সব ছবি ZIP"}</button><button onClick={() => print()}>PDF সেভ</button><button onClick={() => setGrid(!grid)}>{grid ? "▤ পড়ার মোড" : "▦ গ্রিড"}</button></div>
      {groups.filter(g => g.t).length > 0 && <div className="chips">{groups.filter(g => g.t).map((g, n) => <button key={n} onClick={() => document.getElementById("sec" + n)?.scrollIntoView({ behavior: "smooth", block: "start" })}>{g.t}</button>)}</div>}
      {groups.length ? groups.map((g, gi) => { const base = off; off += g.imgs.length; return <section key={gi} id={"sec" + gi}>{g.t && <h2 style={{ fontSize: 18, marginTop: 22 }}>🔖 {g.t}</h2>}<div className={"gal" + (grid ? " grid" : "")}>{g.imgs.map((i, n) => <div className="img" key={i.id} style={{ animationDelay: Math.min(n, 8) * 50 + "ms" }}><img ref={ld} onLoad={e => e.currentTarget.classList.add("ld")} onClick={() => openLb(base + n)} src={src(i.path)} loading="lazy" alt={`${c.name} ${n + 1}`} /><div className="cap"><span>{n + 1}/{g.imgs.length}</span><button onClick={() => dl(i.path, `${n + 1}.jpg`)}>⬇</button></div></div>)}</div></section>; }) : <div className="empty">এই অধ্যায়ে এখনো ছবি নেই। Telegram bot-এ ছবি পাঠাও।</div>}
      {lb !== null && flat[lb] && <Lightbox imgs={flat} i={lb} setI={setLb} close={closeLb} />}
    </>;
  } else {
    const cur = k === "b" ? d.books.find(x => x.id === id) : null;
    if (cur) { parent = ""; title = cur.name; }
    const list = (k === "b" ? d.chapters.filter(x => x.bookId === id) : [...d.books]).sort(cmp).filter(x => x.name.toLowerCase().includes(q.toLowerCase()));
    const sub = x => k === "b" ? `${d.images.filter(i => i.chapterId === x.id).length}টি ছবি` : `${d.chapters.filter(c => c.bookId === x.id).length}টি অধ্যায়`;
    body = <><h2>{cur ? cur.name : "📚 আমার বই"}</h2>
      {(d.books.length > 4 || list.length > 6 || q) && <input className="srch" placeholder="🔍 খোঁজো…" value={q} onChange={e => setQ(e.target.value)} />}
      {list.length ? list.map((x, n) => <button className="item" key={x.id} style={{ animationDelay: Math.min(n, 10) * 45 + "ms" }} onClick={() => go((k === "b" ? "c/" : "b/") + x.id)}><span>{x.name}</span><small>{sub(x)} ›</small></button>) : <div className="empty">{q ? "কিছু পাওয়া যায়নি" : "কিছু নেই। Telegram bot থেকে যোগ করো।"}</div>}</>;
  }
  return <><div className="pb" style={{ width: pg + "%" }} /><div className="w"><header><div className="l">{parent !== null && <button className="ib" onClick={() => go(parent)} aria-label="পিছনে">←</button>}<h1 onClick={() => go("")} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h1></div><div className="sw">{TH.map(([v, l, c]) => <button key={v} title={l} className={th === v ? "on" : ""} style={{ background: c }} onClick={() => pick(v)} />)}</div></header><div className="page" key={h}>{body}</div></div>{top && <button className="ib up" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>↑</button>}</>;
}
