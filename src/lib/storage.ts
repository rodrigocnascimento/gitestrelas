import type { RepoDetails } from "@/types/github";

const CACHE_KEY = "github-repo-cache";
const CACHE_TTL_MS = 60 * 60 * 1000;

function readCache(): Record<string, RepoDetails> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, RepoDetails>;
  } catch {
    return {};
  }
}

function writeCache(map: Record<string, RepoDetails>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // storage full or unavailable
  }
}

export function getCachedRepo(fullName: string): RepoDetails | null {
  const map = readCache();
  const entry = map[fullName.toLowerCase()];
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt < CACHE_TTL_MS) {
    return entry;
  }
  return null;
}

export function setCachedRepo(fullName: string, data: Omit<RepoDetails, "fetchedAt">) {
  const map = readCache();
  map[fullName.toLowerCase()] = { ...data, fetchedAt: Date.now() };
  writeCache(map);
}

export function clearExpiredCache() {
  const map = readCache();
  const now = Date.now();
  for (const key of Object.keys(map)) {
    if (now - map[key].fetchedAt >= CACHE_TTL_MS) {
      delete map[key];
    }
  }
  writeCache(map);
}

export { CACHE_TTL_MS };
