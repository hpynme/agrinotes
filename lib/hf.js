const T = process.env.HF_TOKEN, U = process.env.HF_USER, REPO = `${U}/AgriNotes`;
const H = { Authorization: `Bearer ${T}` };
export const repo = REPO;
async function ensure() {
  await fetch("https://huggingface.co/api/repos/create", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ type: "dataset", name: "AgriNotes", private: true }) });
}
export async function load() {
  let r = await fetch(`https://huggingface.co/datasets/${REPO}/resolve/main/data.json`, { headers: H, cache: "no-store" });
  if (r.status === 404 || r.status === 401) { await ensure(); r = await fetch(`https://huggingface.co/datasets/${REPO}/resolve/main/data.json`, { headers: H, cache: "no-store" }); }
  if (!r.ok) return { books: [], units: [], chapters: [], images: [], state: {} };
  return await r.json();
}
export async function save(data, files = [], deletes = []) {
  const lines = [{ key: "header", value: { summary: "update" } },
    { key: "file", value: { path: "data.json", encoding: "base64", content: Buffer.from(JSON.stringify(data)).toString("base64") } },
    ...files.map(f => ({ key: "file", value: { path: f.path, encoding: "base64", content: f.b64 } })),
    ...deletes.map(p => ({ key: "deletedFile", value: { path: p } }))];
  let r = await fetch(`https://huggingface.co/api/datasets/${REPO}/commit/main`, { method: "POST", headers: { ...H, "Content-Type": "application/x-ndjson" }, body: lines.map(l => JSON.stringify(l)).join("\n") });
  if (!r.ok) { await ensure(); r = await fetch(`https://huggingface.co/api/datasets/${REPO}/commit/main`, { method: "POST", headers: { ...H, "Content-Type": "application/x-ndjson" }, body: lines.map(l => JSON.stringify(l)).join("\n") }); }
  if (!r.ok) throw new Error(await r.text());
}
export const rid = () => Math.random().toString(36).slice(2, 8);
