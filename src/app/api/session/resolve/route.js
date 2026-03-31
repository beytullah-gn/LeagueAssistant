import { resolveShareSession } from "@/lib/server/league-api";
import {
  guardPublicApi,
  jsonError,
  jsonSuccess,
  sanitizeResolveRequest,
} from "@/lib/server/public-api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { body, errorResponse } = await guardPublicApi(request, {
    scope: "session-resolve",
    maxRequests: 30,
    windowMs: 60_000,
    parseBody: true,
    sanitize: sanitizeResolveRequest,
  });

  if (errorResponse) {
    return errorResponse;
  }

  try {
    const response = await resolveShareSession(body.sessionToken);
    return jsonSuccess(response);
  } catch (error) {
    return jsonError(
      "Share session could not be resolved.",
      400,
      error instanceof Error ? error.message : String(error)
    );
  }
}
