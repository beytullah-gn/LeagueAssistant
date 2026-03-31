import { getBootstrapData } from "@/lib/server/league-api";
import { jsonError, jsonSuccess } from "@/lib/server/public-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getBootstrapData();
    return jsonSuccess(payload);
  } catch (error) {
    return jsonError(
      "Bootstrap data could not be loaded.",
      500,
      error instanceof Error ? error.message : String(error)
    );
  }
}
