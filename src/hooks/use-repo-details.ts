import { useQuery } from "@tanstack/react-query";
import type {
  GithubRepoFull,
  Commit,
  Contributor,
  Issue,
  RepoDetails,
} from "@/types/github";
import { getCachedRepo, setCachedRepo } from "@/lib/storage";

const GITHUB_TOKEN = import.meta.env.VITE_GITHUB_TOKEN as string | undefined;

function headers(): Record<string, string> {
  const h: Record<string, string> = { Accept: "application/vnd.github.v3.star+json" };
  if (GITHUB_TOKEN) {
    h["Authorization"] = `Bearer ${GITHUB_TOKEN}`;
  }
  return h;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json() as Promise<T>;
}

async function fetchCommits(owner: string, name: string): Promise<Commit[]> {
  const all: Commit[] = [];
  for (let page = 1; page <= 3; page++) {
    const data = await fetchJson<Commit[]>(
      `https://api.github.com/repos/${owner}/${name}/commits?per_page=100&page=${page}`,
    );
    all.push(...data);
    if (data.length < 100) break;
  }
  return all.slice(0, 250);
}

async function fetchRepoDetails(
  owner: string,
  name: string,
): Promise<RepoDetails> {
  const fullName = `${owner}/${name}`;
  const cached = getCachedRepo(fullName);
  if (cached) return cached;

  const [repo, commits, contributors, issues, ownerRepos] = await Promise.all([
    fetchJson<GithubRepoFull>(
      `https://api.github.com/repos/${owner}/${name}`,
    ),
    fetchCommits(owner, name),
    fetchJson<Contributor[]>(
      `https://api.github.com/repos/${owner}/${name}/contributors?per_page=30`,
    ),
    fetchJson<Issue[]>(
      `https://api.github.com/repos/${owner}/${name}/issues?state=open&per_page=3&sort=created`,
    ),
    fetchJson<GithubRepoFull[]>(
      `https://api.github.com/users/${owner}/repos?per_page=12&sort=stars&type=owner`,
    ),
  ]);

  const details: RepoDetails = {
    repo,
    commits,
    contributors,
    issues,
    ownerRepos,
    fetchedAt: Date.now(),
  };

  setCachedRepo(fullName, details);
  return details;
}

export function useRepoDetails(owner: string, name: string) {
  return useQuery({
    queryKey: ["repo-details", owner.toLowerCase(), name.toLowerCase()],
    queryFn: () => fetchRepoDetails(owner, name),
    enabled: !!owner && !!name,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}
