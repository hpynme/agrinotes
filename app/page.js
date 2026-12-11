"use client";
import { useEffect, useState } from "react";
const TH = [["paper", "Paper"], ["gray", "Soft Gray"], ["sepia", "Sepia"], ["night", "Night"]];
const src = p => "/api/img?p=" + encodeURIComponent(p);
const cmp = (x, y) => x.name.localeCompare(y.name, "bn", { numeric: true });
const save = async (path, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(await (await fetch(src(path))).blob()); a.download = name; a.click(); };
export default function Page() {
  const [d, setD] = useState(null), [h, setH] = useState(""), [th, setTh] = useState("paper"), [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = localStorage.getItem("th"); if (t) { setTh(t); document.documentElement.dataset.theme = t; }
    fetch("/api/data").then(r => r.json()).then(setD);
    const f = () => setH(location.hash.replace(/^#\/?/, "")); f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f);
  }, []);
  const pick = t => { setTh(t); document.documentElement.dataset.theme = t; localStorage.setItem("th", t); };
  const go = x => { location.hash = "/" + x; };
  const [k, id] = h.split("/");
  let body, crumb = null;
  if (!d) body = <div className="empty">লোড হচ্ছে…</div>;
  else if (k === "c") {
    const c = d.chapters.find(x => x.id === id), b = c && d.books.find(x => x.id === c.bookId);
    const all = d.images.filter(i => i.chapterId === id);
    const groups = [{ t: null, f: "", imgs: all.filter(i => !i.sectionId) }, ...d.sections.filter(s => s.chapterId === id).sort(cmp).map(s => ({ t: s.name, f: s.name + "/", imgs: all.filter(i => i.sectionId === s.id) }))].filter(g => g.imgs.length);
    const zip = async () => { setBusy(true); const Z = (await import("jszip")).default, z = new Z();
      for (const g of groups) for (let i = 0; i < g.imgs.length; i++) z.file(`${g.f}${i + 1}.jpg`, await (await fetch(src(g.imgs[i].path))).blob());
      const a = document.createElement("a"); a.href = URL.createObjectURL(await z.generateAsync({ type: "blob" })); a.download = (c?.name || "chapter") + ".zip"; a.click(); setBusy(false); };
    crumb = c && b && <div className="crumb"><a onClick={() => go("")}>বই</a> / <a onClick={() => go("b/" + b.id)}>{b.name}</a></div>;
    body = !c ? <div className="empty">পাওয়া যায়নি</div> : <>
      <h2>{c.name}</h2>
      <div className="bar"><button className="p" disabled={busy || !all.length} onClick={zip}>{busy ? "অপেক্ষা করো…" : "সব ছবি ZIP"}</button><button onClick={() => print()}>PDF সেভ</button></div>
      {groups.length ? groups.map((g, gi) => <section key={gi}>{g.t && <h2 style={{ fontSize: 18 }}>{g.t}</h2>}{g.imgs.map((i, n) => <div className="img" key={i.id}><img src={src(i.path)} loading="lazy" alt={`${c.name} ${n + 1}`} /><div className="cap"><span>{n + 1}/{g.imgs.length}</span><button onClick={() => save(i.path, `${n + 1}.jpg`)}>ডাউনলোড</button></div></div>)}</section>) : <div className="empty">এই অধ্যায়ে এখনো ছবি নেই। Telegram bot-এ ছবি পাঠাও।</div>}
    </>;
  } else {
    const cur = k === "b" ? d.books.find(x => x.id === id) : null;
    const list = (k === "b" ? d.chapters.filter(x => x.bookId === id) : [...d.books]).sort(cmp);
    if (k === "b" && cur) crumb = <div className="crumb"><a onClick={() => go("")}>বই</a></div>;
    body = <><h2>{cur ? cur.name : "বই সমূহ"}</h2>{list.length ? list.map(x => <button className="item" key={x.id} onClick={() => go((k === "b" ? "c/" : "b/") + x.id)}>{x.name}</button>) : <div className="empty">কিছু নেই। Telegram bot থেকে যোগ করো।</div>}</>;
  }
  return <div className="w"><header><h1 onClick={() => go("")}>AgriNotes</h1><select value={th} onChange={e => pick(e.target.value)} aria-label="Theme">{TH.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></header>{crumb}{body}</div>;
}
