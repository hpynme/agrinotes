const T = process.env.HF_TOKEN, U = process.env.HF_USER, REPO = `${U}/AgriNotes`;
const H = { Authorization: `Bearer ${T}` };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ensure() {
  await fetch("https://huggingface.co/api/repos/create", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ type: "dataset", name: "AgriNotes", private: true }) });
}
export async function load() {
  const url = `https://huggingface.co/datasets/${REPO}/resolve/main/data.json`;
  let r = await fetch(url, { headers: H, cache: "no-store" });
  if (r.status === 404 || r.status === 401) { await ensure(); r = await fetch(url, { headers: H, cache: "no-store" }); }
  const d = r.ok ? await r.json() : {};
  d.books = d.books || []; d.chapters = d.chapters || []; d.sections = d.sections || []; d.state = d.state || {};
  const units = d.units || [];
  d.chapters.forEach(c => { if (!c.bookId && c.unitId) c.bookId = (units.find(u => u.id === c.unitId) || {}).bookId; });
  delete d.units; delete d.images;
  return d;
}
export async function save(data, files = [], deletes = []) {
  const lines = [{ key: "header", value: { summary: "update" } }];
  if (data) lines.push({ key: "file", value: { path: "data.json", encoding: "base64", content: Buffer.from(JSON.stringify(data)).toString("base64") } });
  files.forEach(f => lines.push({ key: "file", value: { path: f.path, encoding: "base64", content: f.b64 } }));
  deletes.forEach(p => lines.push({ key: "deletedFile", value: { path: p } }));
  const body = lines.map(l => JSON.stringify(l)).join("\n");
  let err = "";
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://huggingface.co/api/datasets/${REPO}/commit/main`, { method: "POST", headers: { ...H, "Content-Type": "application/x-ndjson" }, body });
    if (r.ok) return;
    err = await r.text(); if (i === 0) await ensure(); await sleep(500 * (i + 1));
  }
  throw new Error(err);
}
export async function listImages() {
  let out = [], url = `https://huggingface.co/api/datasets/${REPO}/tree/main/images?recursive=true&limit=1000`;
  while (url) {
    const r = await fetch(url, { headers: H, cache: "no-store" }); if (!r.ok) break;
    for (const f of await r.json()) if (f.type === "file") { const p = f.path.split("/"); out.push({ path: f.path, chapterId: p[1], sectionId: p[2] === "_" ? null : p[2], id: p[3] }); }
    const m = (r.headers.get("link") || "").match(/<([^>]+)>;\s*rel="next"/); url = m ? m[1] : null;
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}
export const rid = () => Math.random().toString(36).slice(2, 8);
