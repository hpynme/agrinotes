export async function GET(req) {
  const host = new URL(req.url).origin;
  const r = await fetch(`https://api.telegram.org/bot${process.env.TG_TOKEN}/setWebhook?url=${host}/api/telegram`);
  return Response.json(await r.json());
}
