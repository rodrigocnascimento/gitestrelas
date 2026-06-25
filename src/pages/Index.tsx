import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Star, Github, GitFork, ExternalLink, Loader2, Search, User, ChevronDown, Code2, X, ArrowDownWideNarrow, ArrowDownAZ, RefreshCw, History, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from "sonner";
import { DarkModeToggle } from "@/components/DarkModeToggle";
import posthog from "posthog-js";
import type { RepoDisplay } from "@/types/github";
import { formatDate, formatNum } from "@/lib/github";

type RepoData = RepoDisplay;

const DEFAULT_USERNAME = "rodrigocnascimento";
const STORAGE_KEY = "github-stars-username";
const CACHE_KEY = "github-stars-cache";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const RECENT_SEARCHES_KEY = "github-recent-searches";
const MAX_RECENT_SEARCHES = 8;

function formatAge(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

interface CacheEntry {
  repos: RepoData[];
  at: number;
}

type CacheMap = Record<string, CacheEntry>;

function readCacheMap(): CacheMap {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    // Migrate legacy single-user cache shape { user, repos, at }
    if (parsed && typeof parsed === "object" && "user" in parsed && "repos" in parsed) {
      return { [parsed.user as string]: { repos: parsed.repos, at: parsed.at } };
    }
    return (parsed as CacheMap) || {};
  } catch {
    return {};
  }
}

function readCacheEntry(user: string): CacheEntry | null {
  const map = readCacheMap();
  return map[user.toLowerCase()] ?? null;
}

function writeCache(user: string, repos: RepoData[]) {
  if (!repos.length) return;
  try {
    const map = readCacheMap();
    map[user.toLowerCase()] = { repos, at: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((u): u is string => typeof u === "string");
    return [];
  } catch {
    return [];
  }
}

function saveRecentSearch(username: string) {
  try {
    const list = readRecentSearches().filter((u) => u.toLowerCase() !== username.toLowerCase());
    list.unshift(username);
    if (list.length > MAX_RECENT_SEARCHES) list.length = MAX_RECENT_SEARCHES;
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
    return list;
  } catch {
    return readRecentSearches();
  }
}

function removeRecentSearch(username: string): string[] {
  try {
    const list = readRecentSearches().filter((u) => u.toLowerCase() !== username.toLowerCase());
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
    return list;
  } catch {
    return readRecentSearches();
  }
}


const Index = () => {
  const [username, setUsername] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY) || DEFAULT_USERNAME
  );
  const [usernameInput, setUsernameInput] = useState(username);
  const [repos, setRepos] = useState<RepoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    return readRecentSearches();
  });

  const loadStars = useCallback(async (user: string, force = false) => {
    if (!force) {
      const entry = readCacheEntry(user);
      const fresh = entry && Date.now() - entry.at < CACHE_TTL_MS;
      if (entry && entry.repos.length > 0 && fresh) {
        setRepos(entry.repos);
        setCachedAt(entry.at);
        setRecentSearches(saveRecentSearch(user));
        setLoading(false);
        return;
      }
    }

    if (force) {
      posthog.capture("stars_refreshed", { username: user });
    }
    setLoading(true);
    try {
      const token = import.meta.env.VITE_GITHUB_TOKEN as string | undefined;
      const all: RepoData[] = [];
      for (let page = 1; page <= 4; page++) {
        const res = await fetch(
          `https://api.github.com/users/${user}/starred?per_page=100&page=${page}`,
          {
            headers: {
              Accept: "application/vnd.github.v3.star+json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );
        if (!res.ok) {
          throw new Error(
            res.status === 404 ? `User "${user}" not found` : `GitHub API ${res.status}`
          );
        }
        const raw = (await res.json()) as { starred_at: string; repo: RepoData }[];
        for (const item of raw) {
          all.push({ ...item.repo, starred_at: item.starred_at });
        }
        if (raw.length < 100) break;
      }
      if (all.length > 0) {
        writeCache(user, all);
        setCachedAt(Date.now());
      } else {
        setCachedAt(null);
      }
      setRepos(all);
      setRecentSearches(saveRecentSearch(user));
      posthog.capture("stars_loaded", { username: user, count: all.length });
      posthog.capture("recent_search_saved", { username: user });
    } catch (e) {
      posthog.capture("github_api_error", {
        username: user,
        error: e instanceof Error ? e.message : "Unknown error",
      });
      posthog.captureException(e);
      toast.error(e instanceof Error ? e.message : "Failed to load stars");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStars(username);
  }, [username, loadStars]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = usernameInput.trim().replace(/^@/, "");
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(clean)) {
      toast.error("Invalid GitHub username");
      return;
    }
    if (clean.toLowerCase() === username.toLowerCase()) {
      loadStars(clean);
    } else {
      localStorage.setItem(STORAGE_KEY, clean);
      setUsername(clean);
    }
    posthog.capture("username_submitted", { username: clean });
  };

  const selectRecentSearch = (user: string) => {
    setUsernameInput(user);
    localStorage.setItem(STORAGE_KEY, user);
    setUsername(user);
    posthog.capture("recent_search_selected", { username: user });
  };

  const removeRecent = (e: React.MouseEvent, user: string) => {
    e.stopPropagation();
    setRecentSearches(removeRecentSearch(user));
    if (user.toLowerCase() === username.toLowerCase()) {
      setUsernameInput("");
    }
    posthog.capture("recent_search_removed", { username: user });
  };

  const clearRecentSearches = () => {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
    setRecentSearches([]);
    posthog.capture("recent_searches_cleared");
  };

  const [selectedLanguages, setSelectedLanguages] = useState<Set<string>>(new Set());
  const [languageOpen, setLanguageOpen] = useState(false);
  const [langSort, setLangSort] = useState<"count" | "alpha">("count");
  const [sortMode, setSortMode] = useState<"stars" | "recent" | "oldest" | "name">("stars");

  const languageCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of repos) {
      const lang = r.language || "Unknown";
      map.set(lang, (map.get(lang) || 0) + 1);
    }
    const entries = Array.from(map.entries());
    return langSort === "count"
      ? entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      : entries.sort((a, b) => a[0].localeCompare(b[0]));
  }, [repos, langSort]);

  // Reset language selection when repos change (e.g., switching users)
  useEffect(() => {
    setSelectedLanguages(new Set());
  }, [repos]);

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) => {
      const next = new Set(prev);
      const selected = !next.has(lang);
      if (!selected) next.delete(lang);
      else next.add(lang);
      posthog.capture("language_filter_toggled", { language: lang, selected });
      return next;
    });
  };

  const filtered = useMemo(() => {
    const f = repos.filter((r) => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        r.full_name.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.language?.toLowerCase().includes(q);
      const matchesLang =
        selectedLanguages.size === 0 ||
        selectedLanguages.has(r.language || "Unknown");
      return matchesQuery && matchesLang;
    });
    switch (sortMode) {
      case "stars":
        return f.sort((a, b) => b.stargazers_count - a.stargazers_count);
      case "recent":
        return f.sort((a, b) => {
          if (!a.starred_at && !b.starred_at) return 0;
          if (!a.starred_at) return 1;
          if (!b.starred_at) return -1;
          return b.starred_at.localeCompare(a.starred_at);
        });
      case "oldest":
        return f.sort((a, b) => {
          if (!a.starred_at && !b.starred_at) return 0;
          if (!a.starred_at) return 1;
          if (!b.starred_at) return -1;
          return a.starred_at.localeCompare(b.starred_at);
        });
      case "name":
        return f.sort((a, b) => a.full_name.localeCompare(b.full_name));
      default:
        return f;
    }
  }, [repos, query, selectedLanguages, sortMode]);

  const PAGE_SIZE = 20;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [query, selectedLanguages, repos]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    if (!query) return;
    const timeout = setTimeout(() => {
      posthog.capture("repo_filter_applied", { query_length: query.length });
    }, 500);
    return () => clearTimeout(timeout);
  }, [query]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pageNumbers = useMemo(() => {
    const pages: (number | "ellipsis")[] = [];
    const add = (n: number) => pages.push(n);
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) add(i);
    } else {
      add(1);
      if (page > 3) pages.push("ellipsis");
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) add(i);
      if (page < totalPages - 2) pages.push("ellipsis");
      add(totalPages);
    }
    return pages;
  }, [page, totalPages]);

  return (
    <>
      <header className="border-b border-border sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <Github className="h-6 w-6" />
            <span className="font-semibold">GitHub Stars</span>
          </div>
          <div className="flex items-center gap-3">
            <DarkModeToggle />
            <a
              href="https://x.com/_whiletruedo"
              target="_blank"
              rel="noreferrer"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
            >
              <span className="font-semibold">X</span>
              <span>@_whiletruedo</span>
            </a>
            <a
              href="https://github.com/rodrigocnascimento"
              target="_blank"
              rel="noreferrer"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
            >
              <Github className="h-4 w-4" />
              <span>@rodrigocnascimento</span>
            </a>
          </div>
        </div>
      </header>

      <main className="container py-10 max-w-5xl">
        <section className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3">
            Starred repositories
          </h1>
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-muted-foreground text-lg">
              {loading
                ? `Loading stars for @${username}…`
                : `${repos.length} repositories starred by @${username}`}
            </p>
            {!loading && cachedAt && (
              <>
                <span className="text-xs text-muted-foreground">
                  · cached {formatAge(Date.now() - cachedAt)} ago
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => loadStars(username, true)}
                  className="gap-1.5 h-7"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </Button>
              </>
            )}
          </div>
        </section>

        <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="GitHub username"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="h-12 pl-10"
              disabled={loading}
            />
          </div>
          <Button
            type="submit"
            size="lg"
            disabled={loading}
          >
            Load
          </Button>
        </form>

        {recentSearches.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <History className="h-3 w-3" />
                <span>Recent searches</span>
              </div>
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentSearches.map((user) => {
                const isActive = user.toLowerCase() === username.toLowerCase();
                return (
                  <button
                    key={user}
                    type="button"
                    onClick={() => selectRecentSearch(user)}
                    className={`
                      inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-colors
                      ${isActive
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border hover:bg-accent hover:border-foreground/30"
                      }
                    `}
                  >
                    <User className="h-3 w-3 shrink-0" />
                    <span className="max-w-[120px] truncate">{user}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => removeRecent(e, user)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") removeRecent(e as unknown as React.MouseEvent, user); }}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-background/20 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter by name, description, or language"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 pl-10"
            disabled={loading}
          />
        </div>

        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-muted-foreground">Sort by</span>
          <div className="inline-flex rounded-md border border-border overflow-hidden">
            {(["stars", "recent", "oldest", "name"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => { setSortMode(mode); posthog.capture("sort_changed", { sort: mode }); }}
                className={`text-xs px-2.5 py-1 transition-colors ${
                  sortMode === mode
                    ? "bg-primary text-primary-foreground"
                    : "bg-background hover:bg-accent"
                }`}
              >
                {mode === "stars" ? "Stars" : mode === "recent" ? "Recent" : mode === "oldest" ? "Oldest" : "Name"}
              </button>
            ))}
          </div>
        </div>

        {languageCounts.length > 0 && (
          <Collapsible open={languageOpen} onOpenChange={setLanguageOpen} className="mb-6">
            <div className="flex items-center gap-2 flex-wrap">
              <CollapsibleTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Code2 className="h-4 w-4" />
                  Languages
                  {selectedLanguages.size > 0 && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                      {selectedLanguages.size}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${languageOpen ? "rotate-180" : ""}`}
                  />
                </Button>
              </CollapsibleTrigger>
              {selectedLanguages.size > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setSelectedLanguages(new Set()); posthog.capture("language_filters_cleared"); }}
                  className="gap-1 text-muted-foreground"
                >
                  <X className="h-3 w-3" />
                  Clear
                </Button>
              )}
              <span className="text-sm text-muted-foreground ml-auto">
                {filtered.length} of {repos.length}
              </span>
            </div>
            <CollapsibleContent className="mt-3">
              <Card className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-muted-foreground">Sort by</span>
                  <div className="inline-flex rounded-md border border-border overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setLangSort("count")}
                      className={`text-xs px-2.5 py-1 inline-flex items-center gap-1 transition-colors ${
                        langSort === "count"
                          ? "bg-primary text-primary-foreground"
                          : "bg-background hover:bg-accent"
                      }`}
                    >
                      <ArrowDownWideNarrow className="h-3 w-3" />
                      Most used
                    </button>
                    <button
                      type="button"
                      onClick={() => setLangSort("alpha")}
                      className={`text-xs px-2.5 py-1 inline-flex items-center gap-1 transition-colors ${
                        langSort === "alpha"
                          ? "bg-primary text-primary-foreground"
                          : "bg-background hover:bg-accent"
                      }`}
                    >
                      <ArrowDownAZ className="h-3 w-3" />
                      A–Z
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {languageCounts.map(([lang, count]) => {
                    const active = selectedLanguages.has(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(lang)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background border-border hover:bg-accent"
                        }`}
                      >
                        {lang}
                        <span className={`ml-1.5 ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        )}


        {loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Fetching stars…
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {paged.map((repo) => {
              const [o, n] = repo.full_name.split("/");
              return (
              <Card
                key={repo.id}
                className="p-5 hover:shadow-md hover:border-foreground/20 transition-all"
              >
                <div className="flex items-start gap-3 mb-2">
                  <img
                    src={repo.owner.avatar_url}
                    alt={`${repo.owner.login} avatar`}
                    className="h-9 w-9 rounded-md"
                    loading="lazy"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/repo/${o}/${n}`}
                        className="font-semibold hover:underline truncate"
                      >
                        <span className="truncate">{repo.full_name}</span>
                      </Link>
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => posthog.capture("repo_link_clicked", { repo: repo.full_name, language: repo.language })}
                      >
                        <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0 hover:text-foreground transition-colors" />
                      </a>
                    </div>
                    <Link
                      to={`/repo/${o}/${n}`}
                      className="text-[10px] text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-0.5"
                    >
                      <Info className="h-3 w-3" />
                      View details
                    </Link>
                  </div>
                </div>
                {repo.description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {repo.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 text-sm mb-2">
                  <span className="flex items-center gap-1.5">
                    <Star className="h-4 w-4 text-yellow-500" fill="currentColor" />
                    <span className="font-medium">{formatNum(repo.stargazers_count)}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <GitFork className="h-4 w-4" />
                    {formatNum(repo.forks_count)}
                  </span>
                  {repo.language && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                      {repo.language}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                  {repo.starred_at && (
                    <span>★ {formatDate(repo.starred_at)}</span>
                  )}
                  {repo.license && (
                    <span className="px-1.5 py-0.5 rounded-full border border-border">
                      {repo.license.spdx_id}
                    </span>
                  )}
                  {repo.topics.length > 0 && (
                    <span className="truncate max-w-[200px]">
                      {repo.topics.slice(0, 3).join(" · ")}
                      {repo.topics.length > 3 && " …"}
                    </span>
                  )}
                </div>
              </Card>
            )})}
            {filtered.length === 0 && repos.length > 0 && (
              <Card className="p-12 text-center text-muted-foreground border-dashed md:col-span-2">
                No repositories match your filter.
              </Card>
            )}
            {repos.length === 0 && (
              <Card className="p-12 text-center text-muted-foreground border-dashed md:col-span-2">
                No starred repositories found.
              </Card>
            )}
          </div>
        )}

        {!loading && totalPages > 1 && (
          <Pagination className="mt-8">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  aria-disabled={page === 1}
                  tabIndex={page === 1 ? -1 : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  className={page === 1 ? "pointer-events-none text-muted-foreground" : ""}
                />
              </PaginationItem>
              {pageNumbers.map((p, i) =>
                p === "ellipsis" ? (
                  <PaginationItem key={`e-${i}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={p}>
                    <PaginationLink
                      href="#"
                      isActive={p === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(p);
                      }}
                    >
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                )
              )}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  aria-disabled={page === totalPages}
                  tabIndex={page === totalPages ? -1 : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setPage((p) => Math.min(totalPages, p + 1));
                  }}
                  className={page === totalPages ? "pointer-events-none text-muted-foreground" : ""}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </main>
    </>
  );
};

export default Index;
