import type { GithubRepoFull } from "@/types/github";
import { calcActivityLevel, calcRepoAge, formatNum, formatDate, daysSince } from "@/lib/github";

interface Props {
  repo: GithubRepoFull;
  starredAt?: string;
}

export function RepoHeader({ repo, starredAt }: Props) {
  const level = calcActivityLevel(repo);
  const levelColor: Record<string, string> = {
    active: "text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-950",
    slow: "text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-950",
    abandoned: "text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-950",
    archived: "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800",
    disabled: "text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-950",
  };
  const levelLabel: Record<string, string> = {
    active: "Active",
    slow: "Slow maintenance",
    abandoned: "Abandoned",
    archived: "Archived",
    disabled: "Disabled",
  };

  const lastPushDays = daysSince(repo.pushed_at);
  const lastPushLabel =
    lastPushDays === 0
      ? "today"
      : lastPushDays === 1
        ? "1 day ago"
        : `${lastPushDays} days ago`;

  return (
    <div className="border border-border rounded-lg p-5 space-y-4">
      <div className="flex items-start gap-4">
        <img
          src={repo.owner.avatar_url}
          alt={`${repo.owner.login} avatar`}
          className="h-12 w-12 rounded-md"
        />
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">
            {repo.owner.login}/{repo.name}
          </h1>
          {repo.description && (
            <p className="text-muted-foreground text-sm mt-1">
              {repo.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {repo.license && (
          <span className="px-2 py-0.5 rounded-full border border-border">
            {repo.license.spdx_id}
          </span>
        )}
        {repo.fork && (
          <span className="px-2 py-0.5 rounded-full border border-border">
            Fork
          </span>
        )}
        <span className="px-2 py-0.5 rounded-full border border-border">
          {repo.visibility}
        </span>
        <span className="px-2 py-0.5 rounded-full border border-border">
          {repo.size} KB
        </span>
        <span
          className={`px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${levelColor[level]}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          {levelLabel[level]} (last push {lastPushLabel})
        </span>
      </div>

      {repo.topics.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {repo.topics.map((topic) => (
            <span
              key={topic}
              className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground"
            >
              {topic}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className="flex items-center gap-1">
          <span className="font-semibold">{formatNum(repo.stargazers_count)}</span>
          <span className="text-muted-foreground">stars</span>
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <span className="font-semibold text-foreground">{formatNum(repo.forks_count)}</span>
          forks
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <span className="font-semibold text-foreground">{repo.open_issues_count}</span>
          issues
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <span className="font-semibold text-foreground">{formatNum(repo.watchers_count)}</span>
          watchers
        </span>
      </div>

      <div className="text-xs text-muted-foreground space-y-0.5">
        <p>Created {formatDate(repo.created_at)} ({calcRepoAge(repo.created_at)} ago)</p>
        {starredAt && <p>Starred {formatDate(starredAt)}</p>}
      </div>
    </div>
  );
}
