const ROLES = ["top", "jungle", "mid", "adc", "support"];
const RATE_LIMIT_STORE = globalThis.__leagueAssistantRateLimitStore ||
  new Map();

if (!globalThis.__leagueAssistantRateLimitStore) {
  globalThis.__leagueAssistantRateLimitStore = RATE_LIMIT_STORE;
}

function isProduction() {
  return process.env.NODE_ENV === "production";
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getClientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

function buildRateLimitKey(request, scope) {
  return `${scope}:${getClientIp(request)}`;
}

function applyRateLimit(request, scope, maxRequests, windowMs) {
  const now = Date.now();
  const key = buildRateLimitKey(request, scope);
  const current = RATE_LIMIT_STORE.get(key);

  if (!current || current.resetAt <= now) {
    RATE_LIMIT_STORE.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return null;
  }

  if (current.count >= maxRequests) {
    return Math.ceil((current.resetAt - now) / 1000);
  }

  current.count += 1;
  RATE_LIMIT_STORE.set(key, current);
  return null;
}

function validateRole(value) {
  const normalized = normalizeText(value);
  return ROLES.includes(normalized) ? normalized : "";
}

function normalizeSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-']/g, "");
}

function sanitizePickMap(value, { allowRoleKeys = true } = {}) {
  if (!value || typeof value !== "object") {
    return {};
  }

  const result = {};

  if (Array.isArray(value)) {
    value.slice(0, 5).forEach((entry, index) => {
      const role = ROLES[index];
      const slug =
        entry && typeof entry === "object"
          ? normalizeSlug(entry.slug || entry.championSlug || entry.value)
          : normalizeSlug(entry);

      if (slug) {
        result[role] = slug;
      }
    });

    return result;
  }

  for (const [key, rawValue] of Object.entries(value)) {
    const role = allowRoleKeys ? validateRole(key) : "";
    const slug =
      rawValue && typeof rawValue === "object"
        ? normalizeSlug(rawValue.slug || rawValue.championSlug || rawValue.value)
        : normalizeSlug(rawValue);

    if (role && slug) {
      result[role] = slug;
    }
  }

  return result;
}

function sanitizeSlugList(value, limit = 5) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(value.map(normalizeSlug).filter(Boolean))].slice(0, limit);
}

function sanitizeSessionToken(value) {
  const token = String(value || "").trim();

  if (!token || token.length > 5000) {
    return "";
  }

  return token;
}

function buildSanitizedRecommendationPayload(input, requireChampion = false) {
  if (!input || typeof input !== "object") {
    throw new Error("Request body must be a JSON object.");
  }

  const role = validateRole(input.role);

  if (!role) {
    throw new Error("A valid role is required.");
  }

  const payload = {
    role,
    alliedPicks: sanitizePickMap(input.alliedPicks),
    enemyPicks: sanitizePickMap(input.enemyPicks),
    alliedBans: sanitizeSlugList(input.alliedBans),
    enemyBans: sanitizeSlugList(input.enemyBans),
  };

  const candidateChampionSlug = normalizeSlug(input.candidateChampionSlug);
  const championSlug = normalizeSlug(
    input.championSlug || input.lockedChampionSlug
  );

  if (candidateChampionSlug) {
    payload.candidateChampionSlug = candidateChampionSlug;
  }

  if (championSlug) {
    payload.championSlug = championSlug;
  }

  if (requireChampion && !payload.championSlug) {
    throw new Error("A locked champion is required.");
  }

  return payload;
}

async function parseJsonBody(request) {
  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = Number(contentLengthHeader || 0);

  if (contentLengthHeader && Number.isFinite(contentLength) && contentLength > 50_000) {
    throw new Error("Request body is too large.");
  }

  return request.json();
}

export function jsonSuccess(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export function jsonError(message, status, details = "") {
  const payload = {
    error: message,
  };

  if (!isProduction() && details) {
    payload.details = details;
  }

  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function guardPublicApi(request, config) {
  const retryAfterSeconds = applyRateLimit(
    request,
    config.scope,
    config.maxRequests,
    config.windowMs
  );

  if (retryAfterSeconds !== null) {
    return {
      errorResponse: Response.json(
        {
          error: "Too many requests. Please slow down.",
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store, max-age=0",
            "Retry-After": String(retryAfterSeconds),
          },
        }
      ),
    };
  }

  try {
    const body = config.parseBody ? await parseJsonBody(request) : null;
    const sanitized = config.sanitize ? config.sanitize(body) : body;
    return {
      body: sanitized,
      errorResponse: null,
    };
  } catch (error) {
    return {
      errorResponse: jsonError(
        "Request payload is invalid.",
        400,
        error instanceof Error ? error.message : String(error)
      ),
    };
  }
}

export function sanitizePickRequest(body) {
  return buildSanitizedRecommendationPayload(body, false);
}

export function sanitizeGameRequest(body) {
  return buildSanitizedRecommendationPayload(body, true);
}

export function sanitizeShareRequest(body) {
  const payload = buildSanitizedRecommendationPayload(body, false);

  if (payload.candidateChampionSlug && !payload.championSlug) {
    payload.championSlug = payload.candidateChampionSlug;
  }

  return payload;
}

export function sanitizeResolveRequest(body) {
  if (!body || typeof body !== "object") {
    throw new Error("Request body must be a JSON object.");
  }

  const sessionToken = sanitizeSessionToken(body.sessionToken);

  if (!sessionToken) {
    throw new Error("A valid session token is required.");
  }

  return {
    sessionToken,
  };
}
