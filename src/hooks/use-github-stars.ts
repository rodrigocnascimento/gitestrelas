import { useQuery } from "@tanstack/react-query";
import type { StarredRepo, RepoDisplay } from "@/types/github";
import { toRepoDisplay } from "@/lib/github";

const GITHUB_TOKEN = import.meta.env.VITE_GITHUB_TOKEN as string | undefined;

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github.v3.star+json",
  };
  if (GITHUB_TOKEN) {
    h["Authorization"] = `Bearer ${GITHUB_TOKEN}`;
  }
  return h;
}

async function fetchPage(
  username: string,
  page: number,
): Promise<StarredRepo[]> {
  const res = await fetch(
    `https://api.github.com/users/${username}/starred?per_page=100&page=${page}`,
    { headers: headers() },
  );
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? `User "${username}" not found`
        : `GitHub API ${res.status}`,
    );
  }
  return res.json() as Promise<StarredRepo[]>;
}

async function fetchAllStars(username: string): Promise<RepoDisplay[]> {
  const all: StarredRepo[] = [];
  for (let page = 1; page <= 4; page++) {
    const data = await fetchPage(username, page);
    all.push(...data);
    if (data.length < 100) break;
  }
  return all.map(toRepoDisplay);
}

export function useGithubStars(username: string) {
  return useQuery({
    queryKey: ["github-stars", username.toLowerCase()],
    queryFn: () => fetchAllStars(username),
    enabled: username.length > 0,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}
