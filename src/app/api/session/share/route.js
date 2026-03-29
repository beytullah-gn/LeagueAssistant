import { createShareSession } from "@/lib/server/league-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const payload = await request.json();
    const response = await createShareSession(payload);
    return Response.json(response);
  } catch (error) {
    return Response.json(
      {
        error: "Share session could not be created.",
        details: error instanceof Error ? error.message : String(error),
      },
      {
        status: 500,
      }
    );
  }
}
