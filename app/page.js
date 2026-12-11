"use client";
import { useEffect, useState } from "react";
const TH = [["paper","Paper"],["gray","Soft Gray"],["sepia","Sepia"],["night","Night"]];
const src = p => "/api/img?p=" + encodeURIComponent(p);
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
    const c = d.chapters.find(x => x.id === id), u = c && d.units.find(x => x.id === c.unitId), b = u && d.books.find(x => x.id === u.bookId);
    const imgs = d.images.filter(i => i.chapterId === id);
    const zip = async () => { setBusy(true); const Z = (await import("jszip")).default, z = new Z();
      for (let i = 0; i < imgs.length; i++) z.file(`${i + 1}.jpg`, await (await fetch(src(imgs[i].path))).blob());
      const a = document.createElement("a"); a.href = URL.createObjectURL(await z.generateAsync({ type: "blob" })); a.download = (c?.name || "chapter") + ".zip"; a.click(); setBusy(false); };
    const one = async (i, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(await (await fetch(src(i.path))).blob()); a.download = `${n}.jpg`; a.click(); };
    crumb = c && <div className="crumb"><a onClick={() => go("")}>বই</a> / <a onClick={() => go("b/" + b.id)}>{b.name}</a> / <a onClick={() => go("u/" + u.id)}>{u.name}</a></div>;
    body = !c ? <div className="empty">পাওয়া যায়নি</div> : <>
      <h2>{c.name}</h2>
      <div className="bar"><button className="p" disabled={busy || !imgs.length} onClick={zip}>{busy ? "অপেক্ষা করো…" : "সব ছবি ZIP"}</button><button onClick={() => print()}>PDF সেভ</button></div>
      {imgs.length ? imgs.map((i, n) => <div className="img" key={i.id}><img src={src(i.path)} loading="lazy" alt={i.caption || c.name} /><div className="cap"><span>{i.caption || `${n + 1}/${imgs.length}`}</span><button onClick={() => one(i, n + 1)}>ডাউনলোড</button></div></div>) : <div className="empty">এই Chapter-এ এখনো ছবি নেই। Telegram bot-এ ছবি পাঠাও।</div>}
    </>;
  } else {
    const list = (k === "u" ? d.chapters.filter(x => x.unitId === id) : k === "b" ? d.units.filter(x => x.bookId === id) : [...d.books]).sort((x, y) => x.name.localeCompare(y.name, "bn", { numeric: true }));
    const nx = k === "u" ? "c" : k === "b" ? "u" : "b";
    const cur = k === "u" ? d.units.find(x => x.id === id) : k === "b" ? d.books.find(x => x.id === id) : null;
    if (k === "u" && cur) { const b = d.books.find(x => x.id === cur.bookId); crumb = <div className="crumb"><a onClick={() => go("")}>বই</a> / <a onClick={() => go("b/" + b.id)}>{b.name}</a></div>; }
    if (k === "b" && cur) crumb = <div className="crumb"><a onClick={() => go("")}>বই</a></div>;
    body = <>{<h2>{cur ? cur.name : "বই সমূহ"}</h2>}{list.length ? list.map(x => <button className="item" key={x.id} onClick={() => go(nx + "/" + x.id)}>{x.name}</button>) : <div className="empty">কিছু নেই। Telegram bot থেকে যোগ করো।</div>}</>;
  }
  return <div className="w"><header><h1 onClick={() => go("")}>AgriNotes</h1><select value={th} onChange={e => pick(e.target.value)} aria-label="Theme">{TH.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></header>{crumb}{body}</div>;
}
