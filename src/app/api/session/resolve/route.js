import { resolveShareSession } from "@/lib/server/league-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const payload = await request.json();
    const response = await resolveShareSession(payload.sessionToken);
    return Response.json(response);
  } catch (error) {
    return Response.json(
      {
        error: "Share session could not be resolved.",
        details: error instanceof Error ? error.message : String(error),
      },
      {
        status: 400,
      }
    );
  }
}
