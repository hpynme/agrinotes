export const dynamic = "force-dynamic";
const T = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime" };
export async function GET(req) {
  const p = new URL(req.url).searchParams.get("p") || "";
  if (!p.startsWith("images/") || p.includes("..")) return new Response("bad", { status: 400 });
  const h = { Authorization: `Bearer ${process.env.HF_TOKEN}` }, rg = req.headers.get("range"); if (rg) h.Range = rg;
  const r = await fetch(`https://huggingface.co/datasets/${process.env.HF_USER}/AgriNotes/resolve/main/${p}`, { headers: h });
  const out = { "Content-Type": T[p.split(".").pop().toLowerCase()] || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes" };
  for (const k of ["content-length", "content-range"]) if (r.headers.get(k)) out[k] = r.headers.get(k);
  return new Response(r.body, { status: r.status, headers: out });
}
