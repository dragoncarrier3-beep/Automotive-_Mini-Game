import { clientKey, isGame, issueToken, rateLimited } from "@/lib/server/scoreCheck";

export async function POST(req: Request) {
  if (rateLimited(`s:${clientKey(req)}`, 90)) return Response.json({ error: "rate-limited" }, { status: 429 });
  let body: { game?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }
  if (!isGame(body.game)) return Response.json({ error: "unknown-game" }, { status: 400 });
  return Response.json(issueToken(body.game), { headers: { "Cache-Control": "no-store" } });
}
