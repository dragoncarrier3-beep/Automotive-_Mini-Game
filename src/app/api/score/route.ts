import { checkScore, clientKey, rateLimited, type Submission } from "@/lib/server/scoreCheck";

export async function POST(req: Request) {
  if (rateLimited(`c:${clientKey(req)}`, 60)) return Response.json({ ok: false, reason: "rate-limited" }, { status: 429 });
  let body: Submission;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, reason: "bad-json" }, { status: 400 });
  }
  const result = checkScore(body);
  return Response.json(result, { status: result.ok ? 200 : 422, headers: { "Cache-Control": "no-store" } });
}
