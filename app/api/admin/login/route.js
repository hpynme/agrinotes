import { checkPw, issue } from "../../../../lib/auth";
const C = "Path=/; HttpOnly; Secure; SameSite=Strict";
export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!checkPw(password)) { await new Promise(r => setTimeout(r, 900)); return Response.json({ ok: false }, { status: 401 }); }
  const res = Response.json({ ok: true }); res.headers.append("Set-Cookie", `adm=${issue()}; ${C}; Max-Age=604800`); return res;
}
export async function DELETE() { const res = Response.json({ ok: true }); res.headers.append("Set-Cookie", `adm=; ${C}; Max-Age=0`); return res; }
