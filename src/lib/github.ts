import type {
  GithubRepoFull,
  RepoDisplay,
  RepoMetrics,
  ActivityLevel,
  Commit,
  StarredRepo,
} from "@/types/github";

export function toRepoDisplay(item: StarredRepo): RepoDisplay {
  return {
    id: item.repo.id,
    full_name: item.repo.full_name,
    owner: item.repo.owner,
    description: item.repo.description,
    stargazers_count: item.repo.stargazers_count,
    forks_count: item.repo.forks_count,
    language: item.repo.language,
    html_url: item.repo.html_url,
    starred_at: item.starred_at,
    topics: item.repo.topics || [],
    license: item.repo.license,
    archived: item.repo.archived,
    pushed_at: item.repo.pushed_at,
    created_at: item.repo.created_at,
  };
}

export function calcActivityLevel(repo: {
  archived: boolean;
  disabled: boolean;
  pushed_at: string;
}): ActivityLevel {
  if (repo.archived) return "archived";
  if (repo.disabled) return "disabled";
  const days = daysSince(repo.pushed_at);
  if (days <= 90) return "active";
  if (days <= 365) return "slow";
  return "abandoned";
}

export function daysSince(dateStr: string): number {
  const then = new Date(dateStr).getTime();
  return Math.floor((Date.now() - then) / (1000 * 60 * 60 * 24));
}

export function calcRepoAge(createdAt: string): string {
  const years = Math.floor(daysSince(createdAt) / 365);
  if (years < 1) {
    const months = Math.floor(daysSince(createdAt) / 30);
    return months <= 1 ? "1 month" : `${months} months`;
  }
  return years === 1 ? "1 year" : `${years} years`;
}

export function calcRepoMetrics(
  repo: GithubRepoFull,
  commits: Commit[],
  contributorCount: number,
): RepoMetrics {
  const daysSinceCreation = daysSince(repo.created_at) || 1;
  const starsPerMonth = (repo.stargazers_count / daysSinceCreation) * 30;
  const forkRatio = repo.stargazers_count > 0
    ? repo.forks_count / repo.stargazers_count
    : 0;
  const issueDensity = repo.stargazers_count > 0
    ? (repo.open_issues_count / repo.stargazers_count) * 100
    : 0;

  const recentCommits = commits.filter((c) => {
    const d = daysSince(c.commit.committer.date);
    return d <= 180;
  });
  const commitsPerMonth = recentCommits.length / 6;

  return {
    popularityVelocity: Math.round(starsPerMonth * 10) / 10,
    forkRatio: Math.round(forkRatio * 100),
    issueDensity: Math.round(issueDensity * 10) / 10,
    commitsPerMonth: Math.round(commitsPerMonth * 10) / 10,
    daysSinceLastPush: daysSince(repo.pushed_at),
    contributorCount,
    totalCommits: commits.length,
  };
}

export function formatNum(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function groupCommitsByYearMonth(
  commits: Commit[],
): Record<string, Record<string, Commit[]>> {
  const grouped: Record<string, Record<string, Commit[]>> = {};
  for (const c of commits) {
    const d = new Date(c.commit.committer.date);
    const year = d.getFullYear().toString();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    if (!grouped[year]) grouped[year] = {};
    if (!grouped[year][month]) grouped[year][month] = [];
    grouped[year][month].push(c);
  }
  return grouped;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 KB";
  const k = 1024;
  const sizes = ["KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
