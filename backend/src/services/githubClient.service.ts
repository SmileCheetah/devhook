export interface GitHubProfile {
  login: string;
  html_url: string;
  public_repos: number;
  followers: number;
  created_at: string;
  updated_at: string;
}

export interface GitHubRepository {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  size: number;
  topics?: string[];
  updated_at: string;
  pushed_at: string | null;
  default_branch?: string;
  fork: boolean;
  archived: boolean;
  readmeText?: string;
}

export interface GitHubCandidateData {
  profile: GitHubProfile;
  repositories: GitHubRepository[];
}

interface GitHubReadmeResponse {
  encoding: string;
  content: string;
}

export class GitHubApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string = "GITHUB_API_ERROR"
  ) {
    super(message);
  }
}

const GITHUB_API_BASE_URL = "https://api.github.com";

export function extractGitHubUsername(githubUrl: string) {
  try {
    const url = new URL(githubUrl.trim());
    const [username] = url.pathname.split("/").filter(Boolean);

    if (url.hostname !== "github.com" || !username) {
      throw new Error("Invalid GitHub URL");
    }

    return username;
  } catch {
    throw new GitHubApiError("올바른 GitHub 프로필 URL을 입력해주세요.", 400, "GITHUB_INVALID_URL");
  }
}

function createGitHubHeaders() {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return headers;
}

async function fetchGitHub<T>(path: string): Promise<T> {
  const response = await fetch(`${GITHUB_API_BASE_URL}${path}`, {
    headers: createGitHubHeaders()
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new GitHubApiError("GitHub 사용자를 찾을 수 없습니다.", 404, "GITHUB_USER_NOT_FOUND");
    }

    if (response.status === 403) {
      throw new GitHubApiError("GitHub API 요청 한도를 초과했거나 접근이 제한되었습니다.", 403, "GITHUB_RATE_LIMIT");
    }

    throw new GitHubApiError(`GitHub API 요청 실패: ${response.status}`, response.status);
  }

  return (await response.json()) as T;
}

async function fetchRepositoryReadme(owner: string, repo: string) {
  try {
    const readme = await fetchGitHub<GitHubReadmeResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`
    );

    if (readme.encoding !== "base64") {
      return "";
    }

    return Buffer.from(readme.content.replace(/\n/g, ""), "base64").toString("utf8").slice(0, 6000);
  } catch (error) {
    if (error instanceof GitHubApiError && error.status === 404) {
      return "";
    }

    throw error;
  }
}

function pickReadmeTargetRepos(repositories: GitHubRepository[]) {
  return [...repositories]
    .sort((a, b) => {
      const aScore = a.stargazers_count * 2 + a.forks_count + Math.max(0, 30 - Math.floor(daysSince(a.pushed_at ?? a.updated_at)));
      const bScore = b.stargazers_count * 2 + b.forks_count + Math.max(0, 30 - Math.floor(daysSince(b.pushed_at ?? b.updated_at)));
      return bScore - aScore;
    })
    .slice(0, 6);
}

function daysSince(date: string | null) {
  if (!date) return Number.POSITIVE_INFINITY;
  return (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24);
}

export async function fetchGitHubCandidate(githubUrl: string): Promise<GitHubCandidateData> {
  const username = extractGitHubUsername(githubUrl);
  const encodedUsername = encodeURIComponent(username);

  const [profile, repositories] = await Promise.all([
    fetchGitHub<GitHubProfile>(`/users/${encodedUsername}`),
    fetchGitHub<GitHubRepository[]>(`/users/${encodedUsername}/repos?sort=updated&per_page=100`)
  ]);

  const filteredRepositories = repositories.filter((repo) => !repo.fork && !repo.archived);
  const readmeTargetRepos = pickReadmeTargetRepos(filteredRepositories);
  const readmeEntries = await Promise.all(
    readmeTargetRepos.map(async (repo) => [repo.name, await fetchRepositoryReadme(profile.login, repo.name)] as const)
  );
  const readmeMap = new Map(readmeEntries);

  return {
    profile,
    repositories: filteredRepositories.map((repo) => ({
      ...repo,
      readmeText: readmeMap.get(repo.name)
    }))
  };
}
