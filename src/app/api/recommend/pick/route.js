import { getPickRecommendations } from "@/lib/server/league-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const payload = await request.json();
    const response = await getPickRecommendations(payload);
    return Response.json(response);
  } catch (error) {
    return Response.json(
      {
        error: "Pick recommendations could not be generated.",
        details: error instanceof Error ? error.message : String(error),
      },
      {
        status: 500,
      }
    );
  }
}
