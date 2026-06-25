import type { Contributor } from "@/types/github";

interface Props {
  contributors: Contributor[];
}

export function ContributorsList({ contributors }: Props) {
  if (contributors.length === 0) {
    return (
      <div className="border border-border rounded-lg p-6 text-center text-muted-foreground text-sm">
        No contributors found.
      </div>
    );
  }

  const maxContrib = Math.max(...contributors.map((c) => c.contributions), 1);

  return (
    <div className="border border-border rounded-lg p-5">
      <h2 className="text-sm font-semibold mb-4">
        Top Contributors ({contributors.length})
      </h2>
      <div className="space-y-2">
        {contributors.slice(0, 10).map((c, i) => (
          <a
            key={c.id}
            href={c.html_url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 hover:bg-accent rounded-md p-1.5 transition-colors group"
          >
            <span className="text-xs text-muted-foreground w-4 text-right shrink-0">
              {i + 1}
            </span>
            <img
              src={c.avatar_url}
              alt={c.login}
              className="h-6 w-6 rounded-full shrink-0"
            />
            <span className="text-sm flex-1 min-w-0 truncate font-medium group-hover:underline">
              {c.login}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-20 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${(c.contributions / maxContrib) * 100}%`,
                  }}
                />
              </div>
              <span className="text-xs text-muted-foreground w-10 text-right">
                {c.contributions}
              </span>
            </div>
          </a>
        ))}
      </div>
      {contributors.length > 10 && (
        <a
          href={`https://github.com/${contributors[0]?.login}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-3 inline-block"
        >
          View all on GitHub →
        </a>
      )}
    </div>
  );
}
