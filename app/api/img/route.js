export const dynamic = "force-dynamic";
export async function GET(req) {
  const p = new URL(req.url).searchParams.get("p") || "";
  if (!p.startsWith("images/") || p.includes("..")) return new Response("bad", { status: 400 });
  const r = await fetch(`https://huggingface.co/datasets/${process.env.HF_USER}/AgriNotes/resolve/main/${p}`, { headers: { Authorization: `Bearer ${process.env.HF_TOKEN}` } });
  return new Response(r.body, { status: r.status, headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
}
