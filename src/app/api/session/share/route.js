import { createShareSession } from "@/lib/server/league-api";
import {
  guardPublicApi,
  jsonError,
  jsonSuccess,
  sanitizeShareRequest,
} from "@/lib/server/public-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { body, errorResponse } = await guardPublicApi(request, {
    scope: "session-share",
    maxRequests: 20,
    windowMs: 60_000,
    parseBody: true,
    sanitize: sanitizeShareRequest,
  });

  if (errorResponse) {
    return errorResponse;
  }

  try {
    const response = await createShareSession(body);
    return jsonSuccess(response);
  } catch (error) {
    return jsonError(
      "Share session could not be created.",
      500,
      error instanceof Error ? error.message : String(error)
    );
  }
}
