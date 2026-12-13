import { isAdmin } from "../../../../lib/auth";
import { load, save, listImages, rid } from "../../../../lib/hf";
export const dynamic = "force-dynamic";
export async function GET() { return Response.json({ ok: isAdmin() }); }
export async function POST(req) {
  if (!isAdmin()) return Response.json({ error: "auth" }, { status: 401 });
  try {
    const b = await req.json(), d = await load();
    const names = String(b.names || "").split("\n").map(s => s.trim()).filter(Boolean), ids = [];
    if (b.op === "add") {
      for (const name of names) { const id = rid(); ids.push(id); if (b.type === "book") d.books.push({ id, name }); if (b.type === "chapter") d.chapters.push({ id, bookId: b.parent, name }); if (b.type === "section") d.sections.push({ id, chapterId: b.parent, name }); }
      if (ids.length) await save(d);
    } else if (b.op === "rename") {
      const it = { book: d.books, chapter: d.chapters, section: d.sections }[b.type]?.find(x => x.id === b.id);
      if (it && String(b.name || "").trim()) { it.name = String(b.name).trim(); await save(d); }
    } else if (b.op === "delete") {
      const imgs = await listImages(); let cids = [], sids = [];
      if (b.type === "book") { cids = d.chapters.filter(c => c.bookId === b.id).map(c => c.id); d.books = d.books.filter(x => x.id !== b.id); }
      if (b.type === "chapter") cids = [b.id];
      if (b.type === "section") sids = [b.id];
      sids = [...sids, ...d.sections.filter(s => cids.includes(s.chapterId)).map(s => s.id)];
      const gone = imgs.filter(i => b.type === "section" ? i.sectionId === b.id : cids.includes(i.chapterId)).map(i => i.path);
      d.sections = d.sections.filter(s => !sids.includes(s.id)); d.chapters = d.chapters.filter(c => !cids.includes(c.id));
      const A = d.state?.active; if (A && typeof A === "object") { if (cids.includes(A.c)) d.state.active = null; else if (sids.includes(A.s)) d.state.active = { c: A.c, s: null }; }
      await save(d, [], gone);
    } else if (b.op === "deleteMedia") {
      if (!/^images\/\w+\/\w+\/[\w.-]+$/.test(b.path || "")) return Response.json({ error: "bad path" }, { status: 400 });
      await save(null, [], [b.path]);
    }
    return Response.json({ ok: true, ids });
  } catch (e) { return Response.json({ error: String(e.message).slice(0, 300) }, { status: 500 }); }
}
