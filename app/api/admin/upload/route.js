import { isAdmin } from "../../../../lib/auth";
import { lfsPrepare, lfsCommit, save, rid } from "../../../../lib/hf";
export const dynamic = "force-dynamic";
const OK = /^images\/\w+\/\w+\/[\w.-]+$/, EXT = ["jpg", "jpeg", "png", "webp", "gif", "mp4", "m4v", "webm", "mov"];
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  try {
    const b = await req.json();
    if (b.op === "init") {
      const ext = String(b.ext || "").toLowerCase(); if (!EXT.includes(ext) || !/^\w+$/.test(b.chapterId || "") || !/^[0-9a-f]{64}$/.test(b.oid || "")) return Response.json({ error: "bad input" }, { status: 400 });
      const sec = b.sectionId && /^\w+$/.test(b.sectionId) ? b.sectionId : "_";
      const path = `images/${b.chapterId}/${sec}/${String(Math.floor(b.stamp)).padStart(13, "0")}-${rid()}.${ext}`;
      return Response.json({ path, ...(await lfsPrepare(b.oid, b.size)) });
    }
    if (b.op === "commit") { if (!OK.test(b.path || "")) return Response.json({ error: "bad path" }, { status: 400 }); await lfsCommit(b.path, b.oid, b.size, b.verify); return Response.json({ ok: true }); }
    return Response.json({ error: "op" }, { status: 400 });
  } catch (e) { return Response.json({ error: String(e.message).slice(0, 300) }, { status: 500 }); }
}
export async function PUT(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  const path = new URL(req.url).searchParams.get("path") || ""; if (!OK.test(path)) return Response.json({ error: "bad path" }, { status: 400 });
  try { const buf = Buffer.from(await req.arrayBuffer()); if (buf.length > 4.4e6) return Response.json({ error: "too big" }, { status: 413 }); await save(null, [{ path, b64: buf.toString("base64") }]); return Response.json({ ok: true }); }
  catch (e) { return Response.json({ error: String(e.message).slice(0, 300) }, { status: 500 }); }
}
