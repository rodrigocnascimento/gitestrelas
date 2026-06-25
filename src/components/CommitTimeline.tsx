import { useMemo, useState } from "react";
import { GitCommit } from "lucide-react";
import type { Commit } from "@/types/github";
import { groupCommitsByYearMonth, formatDateShort } from "@/lib/github";

interface Props {
  commits: Commit[];
}

const MONTHS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

export function CommitTimeline({ commits }: Props) {
  const [expandedYear, setExpandedYear] = useState<string | null>(null);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);

  const grouped = useMemo(() => groupCommitsByYearMonth(commits), [commits]);

  const years = Object.keys(grouped).sort((a, b) => Number(b) - Number(a));

  if (commits.length === 0) {
    return (
      <div className="border border-border rounded-lg p-6 text-center text-muted-foreground text-sm">
        No commits found.
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg p-5">
      <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
        <GitCommit className="h-4 w-4" />
        Commits Over Time
        <span className="text-muted-foreground font-normal">
          ({commits.length} total)
        </span>
      </h2>
      <div className="space-y-4">
        {years.map((year) => {
          const months = Object.keys(grouped[year]).sort((a, b) => Number(b) - Number(a));
          const yearTotal = months.reduce((s, m) => s + grouped[year][m].length, 0);
          const isYearOpen = expandedYear === year;

          return (
            <div key={year}>
              <button
                type="button"
                onClick={() =>
                  setExpandedYear(isYearOpen ? null : year)
                }
                className="flex items-center gap-2 text-sm font-medium hover:text-foreground/80 transition-colors w-full text-left"
              >
                <span
                  className={`inline-block transition-transform ${
                    isYearOpen ? "rotate-90" : ""
                  }`}
                >
                  ▶
                </span>
                {year}
                <span className="text-muted-foreground font-normal">
                  ({yearTotal} commits)
                </span>
              </button>
              {isYearOpen && (
                <div className="ml-4 mt-2 space-y-3">
                  {months.map((month) => {
                    const monthCommits = grouped[year][month];
                    const isMonthOpen =
                      expandedMonth === `${year}-${month}`;

                    return (
                      <div key={month}>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMonth(
                              isMonthOpen ? null : `${year}-${month}`,
                            )
                          }
                          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-left"
                        >
                          <span
                            className={`inline-block transition-transform ${
                              isMonthOpen ? "rotate-90" : ""
                            }`}
                          >
                            ▶
                          </span>
                          {MONTHS[Number(month) - 1]}
                          <span>({monthCommits.length} commits)</span>
                        </button>
                        {isMonthOpen && (
                          <div className="ml-4 mt-1 space-y-1">
                            {monthCommits.map((c) => (
                              <a
                                key={c.sha}
                                href={c.html_url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-start gap-2 text-xs hover:bg-accent rounded-md p-1.5 transition-colors group"
                              >
                                <GitCommit className="h-3 w-3 mt-0.5 shrink-0 text-muted-foreground" />
                                <span className="flex-1 min-w-0">
                                  <span className="truncate block">
                                    {c.commit.message.split("\n")[0]}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {c.author?.login ?? "unknown"} ·{" "}
                                    {formatDateShort(
                                      c.commit.committer.date,
                                    )}
                                  </span>
                                </span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
