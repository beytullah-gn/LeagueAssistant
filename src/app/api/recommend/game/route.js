import { getGamePlan } from "@/lib/server/league-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const payload = await request.json();
    const response = await getGamePlan(payload);
    return Response.json(response);
  } catch (error) {
    return Response.json(
      {
        error: "In-game guide could not be generated.",
        details: error instanceof Error ? error.message : String(error),
      },
      {
        status: 500,
      }
    );
  }
}
