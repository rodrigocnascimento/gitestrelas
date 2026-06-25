import { BarChart3 } from "lucide-react";
import type { RepoMetrics as RepoMetricsType } from "@/types/github";

interface Props {
  metrics: RepoMetricsType;
}

export function RepoMetrics({ metrics }: Props) {
  return (
    <div className="border border-border rounded-lg p-5">
      <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
        <BarChart3 className="h-4 w-4" />
        Repository Stats
      </h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Popularity velocity</p>
          <p className="text-lg font-bold">{metrics.popularityVelocity}</p>
          <p className="text-xs text-muted-foreground">stars / month</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Fork ratio</p>
          <p className="text-lg font-bold">{metrics.forkRatio}%</p>
          <p className="text-xs text-muted-foreground">
            {metrics.forkRatio < 20
              ? "Low — mostly consumed"
              : metrics.forkRatio < 50
                ? "Medium — some reuse"
                : "High — heavily forked"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Issue density</p>
          <p className="text-lg font-bold">{metrics.issueDensity}</p>
          <p className="text-xs text-muted-foreground">issues per 100★</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Commit velocity</p>
          <p className="text-lg font-bold">{metrics.commitsPerMonth}</p>
          <p className="text-xs text-muted-foreground">commits / month (6m avg)</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Contributors</p>
          <p className="text-lg font-bold">{metrics.contributorCount}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Last push</p>
          <p className="text-lg font-bold">
            {metrics.daysSinceLastPush === 0
              ? "Today"
              : `${metrics.daysSinceLastPush}d ago`}
          </p>
        </div>
      </div>
    </div>
  );
}
