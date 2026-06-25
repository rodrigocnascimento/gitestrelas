import { AlertCircle } from "lucide-react";
import type { Issue } from "@/types/github";

interface Props {
  issues: Issue[];
  owner: string;
  name: string;
}

export function IssuesList({ issues, owner, name }: Props) {
  if (issues.length === 0) {
    return (
      <div className="border border-border rounded-lg p-6 text-center text-muted-foreground text-sm">
        No open issues — проект está saudável!
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg p-5">
      <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
        <AlertCircle className="h-4 w-4" />
        Open Issues ({issues.length})
      </h2>
      <div className="space-y-2">
        {issues.map((issue) => (
          <a
            key={issue.number}
            href={issue.html_url}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-2.5 hover:bg-accent rounded-md p-2 transition-colors group"
          >
            <span className="text-xs text-muted-foreground shrink-0 mt-0.5">
              #{issue.number}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate group-hover:underline">
                {issue.title}
              </p>
              <p className="text-xs text-muted-foreground">
                by {issue.user.login} · {issue.comments} comments
              </p>
              {issue.labels.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {issue.labels.map((label) => (
                    <span
                      key={label.name}
                      className="text-[10px] px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `#${label.color}22`,
                        color: `#${label.color}`,
                        border: `1px solid #${label.color}44`,
                      }}
                    >
                      {label.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </a>
        ))}
      </div>
      <a
        href={`https://github.com/${owner}/${name}/issues`}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-3 inline-block"
      >
        View all issues on GitHub →
      </a>
    </div>
  );
}
