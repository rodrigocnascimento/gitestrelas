import { useNavigate } from "react-router-dom";
import { Star } from "lucide-react";
import type { GithubRepoFull } from "@/types/github";
import { formatNum } from "@/lib/github";

interface Props {
  repos: GithubRepoFull[];
  currentFullName: string;
  owner: string;
}

export function RelatedRepos({ repos, currentFullName, owner }: Props) {
  const navigate = useNavigate();
  const filtered = repos.filter((r) => r.full_name !== currentFullName).slice(0, 6);

  if (filtered.length === 0) {
    return (
      <div className="border border-border rounded-lg p-6 text-center text-muted-foreground text-sm">
        No other repositories by @{owner}.
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg p-5">
      <h2 className="text-sm font-semibold mb-4">
        More from @{owner}
      </h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {filtered.map((repo) => (
          <button
            key={repo.id}
            type="button"
            onClick={() => {
              const [o, n] = repo.full_name.split("/");
              navigate(`/repo/${o}/${n}`);
            }}
            className="text-left border border-border rounded-md p-3 hover:bg-accent hover:border-foreground/20 transition-all"
          >
            <p className="text-sm font-medium truncate">{repo.name}</p>
            {repo.description && (
              <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                {repo.description}
              </p>
            )}
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              {repo.language && (
                <span>{repo.language}</span>
              )}
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3" />
                {formatNum(repo.stargazers_count)}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
