"use client";
import { useEffect, useRef, useState } from "react";
const TH = [["paper", "Paper", "#f4efe4"], ["gray", "Gray", "#e9ecee"], ["sepia", "Sepia", "#ecdfc2"], ["night", "Night", "#17181a"]];
const COV = ["#5b7a64", "#8a6a4f", "#566a85", "#7a5c6e", "#6b6f4a", "#4f7378"];
const src = p => "/api/img?p=" + encodeURIComponent(p);
const cmp = (x, y) => x.name.localeCompare(y.name, "bn", { numeric: true });
const dl = async (path, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(await (await fetch(src(path))).blob()); a.download = name; a.click(); };
const hue = id => COV[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % COV.length];

function Lightbox({ imgs, i, go, close }) {
  const [z, setZ] = useState(1), trk = useRef(null), last = useRef(0), busy = useRef(false);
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
    <div className="top"><b>{i + 1} / {imgs.length}</b><span style={{ display: "flex", gap: 8 }}><button onClick={() => setZ(Math.max(1, z - .75))}>−</button><button onClick={() => setZ(Math.min(5, z + .75))}>+</button><button onClick={() => dl(imgs[i].path, `${i + 1}.jpg`)}>⬇</button><button onClick={close}>✕</button></span></div>
    <div className="trk" ref={trk} onScroll={onScroll} style={{ overflowX: z > 1 ? "hidden" : "auto" }}>
      {imgs.map((m, n) => <div className="sl" key={m.id} style={{ overflow: n === i && z > 1 ? "auto" : "hidden" }}>{Math.abs(n - i) <= 1 && <img src={src(m.path)} alt="" draggable={false} onClick={n === i ? tap : undefined} className={n === i && z > 1 ? "z" : ""} style={n === i && z > 1 ? { width: z * 100 + "%" } : null} />}</div>)}
    </div>
    <div className="bot"><button disabled={i === 0} onClick={() => to(i - 1, true)}>← আগে</button><small style={{ opacity: .55 }}>ডাবল-ট্যাপ করলে জুম</small><button disabled={i === imgs.length - 1} onClick={() => to(i + 1, true)}>পরে →</button></div>
  </div>;
}

export default function Page() {
  const [d, setD] = useState(null), [h, setH] = useState(""), [th, setTh] = useState("paper"), [busy, setBusy] = useState(false), [q, setQ] = useState(""), [grid, setGrid] = useState(false), [pg, setPg] = useState(0), [top, setTop] = useState(false), prev = useRef(null), opened = useRef(false);
  useEffect(() => {
    const t = localStorage.getItem("th"); if (t) { setTh(t); document.documentElement.dataset.theme = t; }
    fetch("/api/data").then(r => r.json()).then(setD);
    const f = () => { const hh = location.hash.replace(/^#\/?/, ""); setH(hh); const r = hh.split("/").slice(0, 2).join("/"); if (r !== prev.current) { prev.current = r; scrollTo(0, 0); setQ(""); } };
    const sc = () => { const m = document.documentElement.scrollHeight - innerHeight; setPg(m > 0 ? scrollY / m * 100 : 0); setTop(scrollY > 500); };
    f(); addEventListener("hashchange", f); addEventListener("scroll", sc, { passive: true });
    return () => { removeEventListener("hashchange", f); removeEventListener("scroll", sc); };
  }, []);
  const cycle = () => { const n = TH[(TH.findIndex(x => x[0] === th) + 1) % TH.length][0]; setTh(n); document.documentElement.dataset.theme = n; localStorage.setItem("th", n); };
  const go = x => { location.hash = "/" + x; };
  const [k, id, zq] = h.split("/");
  const lb = k === "c" && zq && zq[0] === "z" ? +zq.slice(1) : null;
  const ld = el => el && el.complete && el.classList.add("ld");
  let body, parent = null, hero = null;
  if (!d) body = <div>{[0, 1, 2].map(n => <div className="sk" key={n} />)}</div>;
  else if (k === "c") {
    const c = d.chapters.find(x => x.id === id), b = c && d.books.find(x => x.id === c.bookId);
    if (b) parent = "b/" + b.id;
    const all = d.images.filter(i => i.chapterId === id);
    const groups = [{ t: null, f: "", imgs: all.filter(i => !i.sectionId) }, ...d.sections.filter(s => s.chapterId === id).sort(cmp).map(s => ({ t: s.name, f: s.name + "/", imgs: all.filter(i => i.sectionId === s.id) }))].filter(g => g.imgs.length);
    const flat = groups.flatMap(g => g.imgs); let off = 0;
    const openAt = n => { opened.current = true; location.hash = `/c/${id}/z${n}`; };
    const closeLb = () => { if (opened.current) { opened.current = false; history.back(); } else location.replace("#/c/" + id); };
    const zip = async () => { setBusy(true); const Z = (await import("jszip")).default, z = new Z();
      for (const g of groups) for (let i = 0; i < g.imgs.length; i++) z.file(`${g.f}${i + 1}.jpg`, await (await fetch(src(g.imgs[i].path))).blob());
      const a = document.createElement("a"); a.href = URL.createObjectURL(await z.generateAsync({ type: "blob" })); a.download = (c?.name || "chapter") + ".zip"; a.click(); setBusy(false); };
    hero = c && <div className="hero"><span className="k">{b?.name}</span><h1>{c.name}</h1><p>{all.length}টি পৃষ্ঠা</p></div>;
    body = !c ? <div className="empty">পাওয়া যায়নি</div> : <>
      {groups.filter(g => g.t).length > 0 && <div className="chips">{groups.filter(g => g.t).map((g, n) => <button key={n} onClick={() => document.getElementById("sec" + n)?.scrollIntoView({ behavior: "smooth" })}>🔖 {g.t}</button>)}</div>}
      {groups.length ? groups.map((g, gi) => { const base = off; off += g.imgs.length; return <section key={gi} id={"sec" + (g.t ? gi : "x")}>{g.t && <h2 className="sec">{g.t}</h2>}<div className={grid ? "grid" : ""}>{g.imgs.map((i, n) => <div className="sheet" key={i.id} style={{ animationDelay: Math.min(n, 8) * 60 + "ms" }}><b>{n + 1}</b><img ref={ld} onLoad={e => e.currentTarget.classList.add("ld")} onClick={() => openAt(base + n)} src={src(i.path)} loading="lazy" alt={`${c.name} ${n + 1}`} /></div>)}</div></section>; }) : <div className="empty">এই অধ্যায়ে এখনো ছবি নেই।<br />Telegram bot-এ ছবি পাঠাও।</div>}
      {lb !== null && flat[lb] && <Lightbox imgs={flat} i={lb} go={n => location.replace(`#/c/${id}/z${n}`)} close={closeLb} />}
      <div className="dock" style={{ bottom: 78 }}><button className="p" disabled={busy || !all.length} onClick={zip}>{busy ? "…" : "⬇ ZIP"}</button><button onClick={() => print()}>PDF</button><button onClick={() => setGrid(!grid)}>{grid ? "▤" : "▦"}</button></div>
    </>;
  } else {
    const cur = k === "b" ? d.books.find(x => x.id === id) : null;
    if (cur) parent = "";
    const list = (k === "b" ? d.chapters.filter(x => x.bookId === id) : [...d.books]).sort(cmp).filter(x => x.name.toLowerCase().includes(q.toLowerCase()));
    const n = x => k === "b" ? d.images.filter(i => i.chapterId === x.id).length + "টি পৃষ্ঠা" : d.chapters.filter(c => c.bookId === x.id).length + "টি অধ্যায়";
    hero = <div className="hero"><span className="k">{cur ? "সূচিপত্র" : "AgriNotes"}</span><h1>{cur ? cur.name : "আমার বইয়ের তাক"}</h1><p>{list.length}টি {cur ? "অধ্যায়" : "বই"}</p></div>;
    const search = (d.books.length > 6 || list.length > 8 || q) && <input className="srch" placeholder="🔍 খোঁজো…" value={q} onChange={e => setQ(e.target.value)} />;
    body = <>{search}{!list.length ? <div className="empty">{q ? "কিছু পাওয়া যায়নি" : "কিছু নেই। Telegram bot থেকে যোগ করো।"}</div> : k === "b"
      ? list.map((x, i) => <button className="toc" key={x.id} style={{ animationDelay: Math.min(i, 12) * 40 + "ms" }} onClick={() => go("c/" + x.id)}><b>{i + 1}</b><span>{x.name}</span><i /><small>{n(x)}</small></button>)
      : <div className="shelf">{list.map((x, i) => <button className="cover" key={x.id} style={{ background: `linear-gradient(135deg,${hue(x.id)},${hue(x.id)}dd)`, animationDelay: Math.min(i, 12) * 60 + "ms" }} onClick={() => go("b/" + x.id)}><em>{n(x)}</em><strong>{x.name}</strong></button>)}</div>}</>;
  }
  return <><div className="pb" style={{ width: pg + "%" }} /><div className="w">{hero}<div className="page" key={k + "/" + id}>{body}</div></div>
    <div className="dock">{parent !== null && <button onClick={() => go(parent)}>← পিছনে</button>}<button onClick={() => go("")}>🏠</button><button onClick={cycle} aria-label="Theme"><span className="dot" style={{ background: TH.find(x => x[0] === th)[2] }} /></button>{top && <button onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>↑</button>}</div></>;
}
