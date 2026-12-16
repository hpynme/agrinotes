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
  d.books = d.books || []; d.chapters = d.chapters || []; d.sections = d.sections || []; d.state = d.state || {}; d.cfg = d.cfg || {}; d.cfg.bots = d.cfg.bots || [];
  const units = d.units || [];
  d.chapters.forEach(c => { if (!c.bookId && c.unitId) c.bookId = (units.find(u => u.id === c.unitId) || {}).bookId; });
  delete d.units; delete d.images;
  return d;
}
import { createHash } from "crypto";
async function lfsUpload(buf) {
  const oid = createHash("sha256").update(buf).digest("hex"), size = buf.length;
  const r = await fetch(`https://huggingface.co/datasets/${REPO}.git/info/lfs/objects/batch`, { method: "POST", headers: { ...H, Accept: "application/vnd.git-lfs+json", "Content-Type": "application/vnd.git-lfs+json" }, body: JSON.stringify({ operation: "upload", transfers: ["basic"], hash_algo: "sha256", objects: [{ oid, size }] }) });
  if (!r.ok) throw new Error("lfs batch " + r.status + " " + (await r.text()).slice(0, 200));
  const o = (await r.json()).objects?.[0];
  if (o?.error) throw new Error("lfs " + JSON.stringify(o.error));
  const up = o?.actions?.upload;
  if (up) {
    const u = await fetch(up.href, { method: "PUT", headers: up.header || {}, body: buf });
    if (!u.ok) throw new Error("lfs put " + u.status + " " + (await u.text()).slice(0, 200));
    const v = o.actions.verify;
    if (v) { const vr = await fetch(v.href, { method: "POST", headers: { ...(v.header || {}), Accept: "application/vnd.git-lfs+json", "Content-Type": "application/vnd.git-lfs+json" }, body: JSON.stringify({ oid, size }) }); if (!vr.ok) throw new Error("lfs verify " + vr.status); }
  }
  return { oid, size };
}
async function commit(lines) {
  const body = lines.map(l => JSON.stringify(l)).join("\n"); let err = "";
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://huggingface.co/api/datasets/${REPO}/commit/main`, { method: "POST", headers: { ...H, "Content-Type": "application/x-ndjson" }, body });
    if (r.ok) return;
    err = await r.text(); if (i === 0) await ensure(); await sleep(500 * (i + 1));
  }
  throw new Error(err);
}
export async function save(data, files = [], deletes = []) {
  const lines = [{ key: "header", value: { summary: "update" } }];
  if (data) lines.push({ key: "file", value: { path: "data.json", encoding: "base64", content: Buffer.from(JSON.stringify(data)).toString("base64") } });
  for (const f of files) { const { oid, size } = await lfsUpload(Buffer.from(f.b64, "base64")); lines.push({ key: "lfsFile", value: { path: f.path, algo: "sha256", oid, size } }); }
  deletes.forEach(p => lines.push({ key: "deletedFile", value: { path: p } }));
  await commit(lines);
}
export async function lfsPrepare(oid, size) {
  const r = await fetch(`https://huggingface.co/datasets/${REPO}.git/info/lfs/objects/batch`, { method: "POST", headers: { ...H, Accept: "application/vnd.git-lfs+json", "Content-Type": "application/vnd.git-lfs+json" }, body: JSON.stringify({ operation: "upload", transfers: ["basic"], hash_algo: "sha256", objects: [{ oid, size }] }) });
  if (!r.ok) throw new Error("lfs batch " + r.status);
  const o = (await r.json()).objects?.[0]; if (o?.error) throw new Error("lfs " + JSON.stringify(o.error));
  const a = o?.actions; return a?.upload ? { put: a.upload, verify: a.verify || null } : { exists: true };
}
export async function lfsCommit(path, oid, size, verify) {
  if (verify && /^https:\/\/([\w-]+\.)*huggingface\.co\//.test(verify.href)) await fetch(verify.href, { method: "POST", headers: { ...(verify.header || {}), Accept: "application/vnd.git-lfs+json", "Content-Type": "application/vnd.git-lfs+json" }, body: JSON.stringify({ oid, size }) });
  await commit([{ key: "header", value: { summary: "upload" } }, { key: "lfsFile", value: { path, algo: "sha256", oid, size } }]);
}
export async function listImages() {
  let out = [], url = `https://huggingface.co/api/datasets/${REPO}/tree/main/images?recursive=true&limit=1000`;
  while (url) {
    const r = await fetch(url, { headers: H, cache: "no-store" }); if (!r.ok) break;
    for (const f of await r.json()) if (f.type === "file") { const p = f.path.split("/"); out.push({ path: f.path, chapterId: p[1], sectionId: p[2] === "_" ? null : p[2], id: p[3], type: ["mp4", "webm", "mov", "m4v"].includes(f.path.split(".").pop().toLowerCase()) ? "video" : "image" }); }
    const m = (r.headers.get("link") || "").match(/<([^>]+)>;\s*rel="next"/); url = m ? m[1] : null;
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}
export const rid = () => Math.random().toString(36).slice(2, 8);
export async function loadJson(path, def) { const r = await fetch(`https://huggingface.co/datasets/${REPO}/resolve/main/${path}`, { headers: H, cache: "no-store" }); if (!r.ok) return def; try { return await r.json(); } catch { return def; } }
export async function putJson(path, obj) { await commit([{ key: "header", value: { summary: "update " + path } }, { key: "file", value: { path, encoding: "base64", content: Buffer.from(JSON.stringify(obj)).toString("base64") } }]); }
