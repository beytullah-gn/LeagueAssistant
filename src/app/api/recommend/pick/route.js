import { getPickRecommendations } from "@/lib/server/league-api";
import {
  guardPublicApi,
  jsonError,
  jsonSuccess,
  sanitizePickRequest,
} from "@/lib/server/public-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { body, errorResponse } = await guardPublicApi(request, {
    scope: "pick",
    maxRequests: 80,
    windowMs: 60_000,
    parseBody: true,
    sanitize: sanitizePickRequest,
  });

  if (errorResponse) {
    return errorResponse;
  }

  try {
    const response = await getPickRecommendations(body);
    return jsonSuccess(response);
  } catch (error) {
    return jsonError(
      "Pick recommendations could not be generated.",
      500,
      error instanceof Error ? error.message : String(error)
    );
  }
}
