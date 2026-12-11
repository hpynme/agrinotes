import { load } from "../../../lib/hf";
export const dynamic = "force-dynamic";
export async function GET() { const d = await load(); delete d.state; return Response.json(d); }
