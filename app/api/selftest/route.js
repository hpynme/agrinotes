import { save, listImages } from "../../../lib/hf";
export const dynamic = "force-dynamic";
export async function GET() {
  const path = "images/zzselftest/_/0000000000-t.jpg";
  const bin = Buffer.from([0xff,0xd8,0xff,0xe0,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0,0,0,1,2,3,250,251,252]);
  try {
    await save(null, [{ path, b64: bin.toString("base64") }]);
    const l = (await listImages()).filter(i => i.chapterId === "zzselftest").length;
    const r = await fetch(`https://huggingface.co/datasets/${process.env.HF_USER}/AgriNotes/resolve/main/${path}`, { headers: { Authorization: `Bearer ${process.env.HF_TOKEN}` } });
    const got = (await r.arrayBuffer()).byteLength;
    await save(null, [], [path]);
    return Response.json({ ok: true, listed: l, readStatus: r.status, bytes: got });
  } catch (e) { return Response.json({ ok: false, err: String(e.message).slice(0, 500) }); }
}
