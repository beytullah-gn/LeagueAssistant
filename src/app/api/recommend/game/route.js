import { getGamePlan } from "@/lib/server/league-api";
import {
  guardPublicApi,
  jsonError,
  jsonSuccess,
  sanitizeGameRequest,
} from "@/lib/server/public-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { body, errorResponse } = await guardPublicApi(request, {
    scope: "game",
    maxRequests: 60,
    windowMs: 60_000,
    parseBody: true,
    sanitize: sanitizeGameRequest,
  });

  if (errorResponse) {
    return errorResponse;
  }

  try {
    const response = await getGamePlan(body);
    return jsonSuccess(response);
  } catch (error) {
    return jsonError(
      "In-game guide could not be generated.",
      500,
      error instanceof Error ? error.message : String(error)
    );
  }
}
