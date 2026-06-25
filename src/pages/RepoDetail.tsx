import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useRepoDetails } from "@/hooks/use-repo-details";
import { calcRepoMetrics } from "@/lib/github";
import { RepoHeader } from "@/components/RepoHeader";
import { CloneCommand } from "@/components/CloneCommand";
import { CommitTimeline } from "@/components/CommitTimeline";
import { ContributorsList } from "@/components/ContributorsList";
import { IssuesList } from "@/components/IssuesList";
import { RelatedRepos } from "@/components/RelatedRepos";
import { RepoMetrics } from "@/components/RepoMetrics";

export function RepoDetail() {
  const { owner = "", name = "" } = useParams<{ owner: string; name: string }>();
  const navigate = useNavigate();
  const { data, isLoading, error } = useRepoDetails(owner, name);

  if (isLoading) {
    return (
      <div className="container py-20 max-w-5xl">
        <div className="flex items-center justify-center text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading repository data…
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container py-20 max-w-5xl">
        <div className="text-center">
          <p className="text-lg font-medium mb-2">Failed to load repository</p>
          <p className="text-sm text-muted-foreground mb-4">
            {error instanceof Error ? error.message : "Unknown error"}
          </p>
          <Link
            to="/"
            className="text-sm text-primary hover:underline inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to stars
          </Link>
        </div>
      </div>
    );
  }

  const { repo, commits, contributors, issues, ownerRepos } = data;
  const metrics = calcRepoMetrics(repo, commits, contributors.length);

  return (
    <>
      <header className="border-b border-border sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container max-w-5xl flex items-center justify-between py-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <Link
            to="/"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            All stars
          </Link>
        </div>
      </header>

      <main className="container py-8 max-w-5xl space-y-6">
        <RepoHeader repo={repo} />

        <CloneCommand cloneUrl={repo.clone_url} sshUrl={repo.ssh_url} />

        <CommitTimeline commits={commits} />

        <div className="grid gap-6 md:grid-cols-2">
          <ContributorsList contributors={contributors} />
          <IssuesList issues={issues} owner={owner} name={name} />
        </div>

        <RelatedRepos
          repos={ownerRepos}
          currentFullName={repo.full_name}
          owner={owner}
        />

        <RepoMetrics metrics={metrics} />
      </main>
    </>
  );
}
