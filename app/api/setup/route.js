export async function GET(req) {
  const host = new URL(req.url).origin, api = `https://api.telegram.org/bot${process.env.TG_TOKEN}`;
  const r = await fetch(`${api}/setWebhook?url=${host}/api/telegram`);
  await fetch(`${api}/setMyCommands`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commands: [{ command: "start", description: "মেনু" }, { command: "active", description: "এখন কোথায় ছবি যাচ্ছে" }] }) });
  return Response.json(await r.json());
}
