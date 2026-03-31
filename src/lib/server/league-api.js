const DEFAULT_LEAGUE_DIRECTUS_URL = "http://127.0.0.1:8056/league";
const REQUEST_TIMEOUT_MS = Number(process.env.LEAGUE_DIRECTUS_TIMEOUT_MS || 15_000);
const ROLES = ["top", "jungle", "mid", "adc", "support"];

function getLeagueBaseUrl() {
  const value = process.env.LEAGUE_DIRECTUS_URL?.trim();
  return value || DEFAULT_LEAGUE_DIRECTUS_URL;
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-']/g, "");
}

function normalizeRole(value) {
  const normalized = normalizeText(value);
  return ROLES.includes(normalized) ? normalized : "mid";
}

function sanitizePickMap(value) {
  if (!value || typeof value !== "object") {
    return {};
  }

  const result = {};

  if (Array.isArray(value)) {
    value.slice(0, 5).forEach((entry, index) => {
      const slug =
        entry && typeof entry === "object"
          ? normalizeSlug(entry.slug || entry.championSlug || entry.value)
          : normalizeSlug(entry);

      if (slug) {
        result[ROLES[index]] = slug;
      }
    });

    return result;
  }

  for (const [key, rawValue] of Object.entries(value)) {
    const role = normalizeRole(key);
    const slug =
      rawValue && typeof rawValue === "object"
        ? normalizeSlug(rawValue.slug || rawValue.championSlug || rawValue.value)
        : normalizeSlug(rawValue);

    if (ROLES.includes(role) && slug) {
      result[role] = slug;
    }
  }

  return result;
}

function sanitizeSlugList(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(value.map(normalizeSlug).filter(Boolean))].slice(0, 5);
}

function sanitizeRequestPayload(payload) {
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  return {
    ...payload,
    role: payload.role ? normalizeRole(payload.role) : payload.role,
    alliedPicks: sanitizePickMap(payload.alliedPicks),
    enemyPicks: sanitizePickMap(payload.enemyPicks),
    alliedBans: sanitizeSlugList(payload.alliedBans),
    enemyBans: sanitizeSlugList(payload.enemyBans),
    candidateChampionSlug: normalizeSlug(payload.candidateChampionSlug),
    championSlug: normalizeSlug(payload.championSlug || payload.lockedChampionSlug),
  };
}

function createHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };

  const leagueApiToken =
    process.env.LEAGUE_API_TOKEN?.trim() ||
    process.env.LEAGUE_DIRECTUS_TOKEN?.trim();

  if (leagueApiToken) {
    headers["X-League-Api-Token"] = leagueApiToken;
  }

  return headers;
}

async function requestLeague(pathname, options = {}) {
  const method = options.method || "GET";
  const requestOptions = {
    method,
    headers: createHeaders(),
  };

  if (options.body) {
    requestOptions.body = JSON.stringify(sanitizeRequestPayload(options.body));
  }

  if (method === "GET") {
    if (options.cache === "no-store") {
      requestOptions.cache = "no-store";
    } else {
      requestOptions.next = {
        revalidate: options.revalidate ?? 60,
      };
    }
  } else {
    requestOptions.cache = "no-store";
  }

  const response = await fetch(`${getLeagueBaseUrl()}${pathname}`, {
    ...requestOptions,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    let message = `League API request failed with status ${response.status}.`;

    try {
      const payload = await response.json();
      if (payload?.details) {
        message = payload.details;
      } else if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Ignore JSON parsing errors and use the generic message.
    }

    throw new Error(message);
  }

  return response.json();
}

export async function getBootstrapData() {
  return requestLeague("/bootstrap", {
    method: "GET",
    cache: "no-store",
  });
}

export async function getPickRecommendations(payload) {
  return requestLeague("/recommend/pick", {
    method: "POST",
    body: payload,
  });
}

export async function getGamePlan(payload) {
  return requestLeague("/recommend/game", {
    method: "POST",
    body: payload,
  });
}

export async function createShareSession(payload) {
  return requestLeague("/session/share", {
    method: "POST",
    body: payload,
  });
}

export async function resolveShareSession(sessionToken) {
  return requestLeague("/session/resolve", {
    method: "POST",
    body: {
      sessionToken,
    },
  });
}
