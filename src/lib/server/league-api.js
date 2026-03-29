const DEFAULT_LEAGUE_DIRECTUS_URL = "http://127.0.0.1:8056/league";

function getLeagueBaseUrl() {
  const value = process.env.LEAGUE_DIRECTUS_URL?.trim();
  return value || DEFAULT_LEAGUE_DIRECTUS_URL;
}

function createHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };

  if (process.env.LEAGUE_DIRECTUS_TOKEN) {
    headers.Authorization = `Bearer ${process.env.LEAGUE_DIRECTUS_TOKEN}`;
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
    requestOptions.body = JSON.stringify(options.body);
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

  const response = await fetch(`${getLeagueBaseUrl()}${pathname}`, requestOptions);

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
