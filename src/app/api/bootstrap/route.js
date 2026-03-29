import { getBootstrapData } from "@/lib/server/league-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getBootstrapData();
    return Response.json(payload);
  } catch (error) {
    return Response.json(
      {
        error: "Bootstrap data could not be loaded.",
        details: error instanceof Error ? error.message : String(error),
      },
      {
        status: 500,
      }
    );
  }
}
