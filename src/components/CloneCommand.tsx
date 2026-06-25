import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface Props {
  cloneUrl: string;
  sshUrl: string;
}

export function CloneCommand({ cloneUrl, sshUrl }: Props) {
  const [copied, setCopied] = useState(false);
  const [useSSH, setUseSSH] = useState(false);
  const url = useSSH ? sshUrl : cloneUrl;
  const cmd = `git clone ${url}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <div className="border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">Clone</span>
        <button
          type="button"
          onClick={() => setUseSSH(!useSSH)}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {useSSH ? "Use HTTPS" : "Use SSH"}
        </button>
      </div>
      <div className="flex items-center gap-2">
        <code className="flex-1 text-sm bg-muted px-3 py-2 rounded-md overflow-x-auto whitespace-nowrap font-mono">
          {cmd}
        </code>
        <button
          type="button"
          onClick={copy}
          className="shrink-0 p-2 rounded-md border border-border hover:bg-accent transition-colors"
          title="Copy"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
