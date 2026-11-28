import "server-only";

/**
 * Server-side Hypixel + Mojang client.
 *
 * The API key never leaves the server: the browser talks to our own routes,
 * which call Hypixel with the `API-Key` header. Responses are cached in
 * memory so repeat views don't burn the key's rate limit.
 */

const HYPIXEL = "https://api.hypixel.net/v2";
const PROFILE_TTL_MS = 3 * 60 * 1000;
const UUID_TTL_MS = 60 * 60 * 1000;

export type LookupErrorCode =
  | "no_api_key"
  | "invalid_name"
  | "player_not_found"
  | "no_profiles"
  | "bad_api_key"
  | "rate_limited"
  | "upstream";

export class LookupError extends Error {
  constructor(
    public code: LookupErrorCode,
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

interface CacheEntry<T> {
  value: T;
  expires: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const MAX_CACHE = 500;

async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const value = await load();
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { value, expires: Date.now() + ttl });
  return value;
}

export function hasApiKey(): boolean {
  return Boolean(process.env.HYPIXEL_API_KEY);
}

async function getJson(url: string, headers?: Record<string, string>) {
  let res: Response;
  try {
    res = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(12_000) });
  } catch {
    throw new LookupError("upstream", `Could not reach ${new URL(url).host}.`, 502);
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON body; handled by status below */
  }
  return { res, body: body as Record<string, unknown> | null };
}

export interface PlayerIdentity {
  uuid: string;
  name: string;
}

const NAME_RE = /^[A-Za-z0-9_]{1,16}$/;
const UUID_RE = /^[0-9a-f]{32}$/;

/** Resolve a Minecraft username (or UUID) to a canonical name + undashed UUID. */
export async function resolvePlayer(input: string): Promise<PlayerIdentity> {
  const raw = input.trim();
  const asUuid = raw.replace(/-/g, "").toLowerCase();

  if (UUID_RE.test(asUuid)) {
    return cached(`uuid:${asUuid}`, UUID_TTL_MS, async () => {
      const { res, body } = await getJson(
        `https://sessionserver.mojang.com/session/minecraft/profile/${asUuid}`,
      );
      if (res.ok && body?.name) return { uuid: asUuid, name: String(body.name) };
      return { uuid: asUuid, name: asUuid };
    });
  }

  if (!NAME_RE.test(raw)) {
    throw new LookupError(
      "invalid_name",
      "Minecraft names are 1–16 letters, digits or underscores.",
      400,
    );
  }

  return cached(`name:${raw.toLowerCase()}`, UUID_TTL_MS, async () => {
    const sources = [
      `https://api.minecraftservices.com/minecraft/profile/lookup/name/${raw}`,
      `https://api.mojang.com/users/profiles/minecraft/${raw}`,
    ];
    let reachable = false;
    for (const url of sources) {
      try {
        const { res, body } = await getJson(url);
        reachable = true;
        if (res.ok && body?.id) {
          return { uuid: String(body.id).replace(/-/g, ""), name: String(body.name ?? raw) };
        }
        if (res.status === 404 || res.status === 204) break;
      } catch {
        /* try the next source */
      }
    }
    if (!reachable) {
      throw new LookupError("upstream", "Could not reach Mojang to look up that name.", 502);
    }
    throw new LookupError("player_not_found", `No Minecraft account is named "${raw}".`, 404);
  });
}

async function hypixel(path: string): Promise<Record<string, unknown>> {
  const key = process.env.HYPIXEL_API_KEY;
  if (!key) {
    throw new LookupError(
      "no_api_key",
      "This server has no Hypixel API key. Set HYPIXEL_API_KEY and restart.",
      503,
    );
  }
  const { res, body } = await getJson(`${HYPIXEL}${path}`, { "API-Key": key });
  if (res.status === 403) {
    throw new LookupError(
      "bad_api_key",
      "Hypixel rejected the server's API key. Development keys expire, so generate a new one at developer.hypixel.net.",
      502,
    );
  }
  if (res.status === 429) {
    throw new LookupError(
      "rate_limited",
      "Hypixel's rate limit was hit. Try again in a minute.",
      429,
    );
  }
  if (!res.ok || !body || body.success === false) {
    const cause = body && typeof body.cause === "string" ? ` (${body.cause})` : "";
    throw new LookupError("upstream", `Hypixel returned an error${cause}.`, 502);
  }
  return body;
}

/** Raw `profiles` array for a player; throws `no_profiles` when empty. */
export async function fetchProfiles(uuid: string): Promise<Record<string, unknown>[]> {
  return cached(`profiles:${uuid}`, PROFILE_TTL_MS, async () => {
    const body = await hypixel(`/skyblock/profiles?uuid=${uuid}`);
    const profiles = body.profiles;
    if (!Array.isArray(profiles) || profiles.length === 0) {
      throw new LookupError("no_profiles", "That player has no SkyBlock profiles.", 404);
    }
    return profiles as Record<string, unknown>[];
  });
}

/**
 * One member's museum (donated items). Null when the profile has none or
 * the Museum API setting is off.
 */
export async function fetchMuseum(profileId: string, uuid: string): Promise<Record<string, unknown> | null> {
  return cached(`museum:${profileId}:${uuid}`, PROFILE_TTL_MS, async () => {
    try {
      const body = await hypixel(`/skyblock/museum?profile=${profileId}`);
      const members = body.members as Record<string, Record<string, unknown>> | undefined;
      return members?.[uuid] ?? null;
    } catch (err) {
      if (err instanceof LookupError && err.code === "upstream") return null;
      throw err;
    }
  });
}

/** Garden data lives on its own endpoint; missing gardens resolve to null. */
export async function fetchGarden(profileId: string): Promise<Record<string, unknown> | null> {
  return cached(`garden:${profileId}`, PROFILE_TTL_MS, async () => {
    try {
      const body = await hypixel(`/skyblock/garden?profile=${profileId}`);
      return (body.garden as Record<string, unknown>) ?? null;
    } catch (err) {
      if (err instanceof LookupError && err.code === "upstream") return null;
      throw err;
    }
  });
}
