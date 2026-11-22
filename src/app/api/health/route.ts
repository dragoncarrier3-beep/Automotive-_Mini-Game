import { secretConfigured } from "@/lib/server/scoreCheck";

export async function GET() {
  return Response.json(
    {
      ok: true,
      service: "score-check",
      time: new Date().toISOString(),
      signingSecret: secretConfigured() ? "configured" : "default-demo-secret",
      region: process.env.VERCEL_REGION ?? null,
      persistence: "none (stateless demo API; game data is stored in the browser)",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
