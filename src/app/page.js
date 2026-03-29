import LeagueAssistantApp from "@/components/league-assistant-app";
import {
  getBootstrapData,
  resolveShareSession,
} from "@/lib/server/league-api";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  let initialBootstrap = null;
  let initialError = "";
  let initialSession = null;
  const resolvedSearchParams = await searchParams;

  try {
    initialBootstrap = await getBootstrapData();
  } catch (error) {
    initialError = error instanceof Error ? error.message : String(error);
  }

  if (resolvedSearchParams?.session) {
    try {
      const payload = await resolveShareSession(resolvedSearchParams.session);
      initialSession = payload.state || null;
    } catch (error) {
      initialError = error instanceof Error ? error.message : String(error);
    }
  }

  return (
    <LeagueAssistantApp
      initialBootstrap={initialBootstrap}
      initialError={initialError}
      initialSession={initialSession}
    />
  );
}
