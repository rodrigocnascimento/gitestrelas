export interface GithubOwner {
  login: string;
  id: number;
  avatar_url: string;
  html_url: string;
}

export interface GithubLicense {
  key: string;
  name: string;
  spdx_id: string;
  url: string;
  node_id: string;
}

export interface GithubRepoFull {
  id: number;
  node_id: string;
  name: string;
  full_name: string;
  private: boolean;
  owner: GithubOwner;
  html_url: string;
  description: string | null;
  fork: boolean;
  url: string;
  language: string | null;
  forks_count: number;
  stargazers_count: number;
  watchers_count: number;
  size: number;
  default_branch: string;
  open_issues_count: number;
  topics: string[];
  has_issues: boolean;
  has_projects: boolean;
  has_wiki: boolean;
  has_pages: boolean;
  has_downloads: boolean;
  archived: boolean;
  disabled: boolean;
  visibility: "public" | "private";
  pushed_at: string;
  created_at: string;
  updated_at: string;
  license: GithubLicense | null;
  subscribers_count: number;
  network_count: number;
  homepage: string | null;
  clone_url: string;
  ssh_url: string;
  forks: number;
  open_issues: number;
  watchers: number;
  mirror_url: string | null;
}

export interface StarredRepo {
  starred_at: string;
  repo: GithubRepoFull;
}

export interface RepoDisplay {
  id: number;
  full_name: string;
  owner: GithubOwner;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  html_url: string;
  starred_at: string;
  topics: string[];
  license: GithubLicense | null;
  archived: boolean;
  pushed_at: string;
  created_at: string;
}

export interface Commit {
  sha: string;
  commit: {
    message: string;
    author: { name: string; email: string; date: string };
    committer: { name: string; email: string; date: string };
  };
  author: { login: string; avatar_url: string; html_url: string } | null;
  committer: { login: string; avatar_url: string; html_url: string } | null;
  html_url: string;
}

export interface Contributor {
  login: string;
  id: number;
  avatar_url: string;
  html_url: string;
  contributions: number;
}

export interface Issue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  user: { login: string; avatar_url: string; html_url: string };
  labels: { name: string; color: string }[];
  comments: number;
}

export interface RepoDetails {
  repo: GithubRepoFull;
  commits: Commit[];
  contributors: Contributor[];
  issues: Issue[];
  ownerRepos: GithubRepoFull[];
  fetchedAt: number;
}

export interface RepoMetrics {
  popularityVelocity: number;
  forkRatio: number;
  issueDensity: number;
  commitsPerMonth: number;
  daysSinceLastPush: number;
  contributorCount: number;
  totalCommits: number;
}

export type ActivityLevel = "active" | "slow" | "abandoned" | "archived" | "disabled";

export type SortMode = "stars" | "starred_at_asc" | "starred_at_desc" | "name";
