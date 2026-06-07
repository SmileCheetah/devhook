import type { CandidateFileAnalysis, RepoFileAnalysis } from "../../types/github.js";
import type { GitHubRepository } from "../../services/githubClient.service.js";
import { detectStackFromFiles } from "./detectStackFromFiles.js";

const GITHUB_API_BASE_URL = "https://api.github.com";
const MAX_ANALYZED_REPOS = 5;

const TARGET_FILES = [
  "package.json",
  "docker-compose.yml",
  "Dockerfile",
  ".github/workflows/ci.yml",
  ".github/workflows/main.yml",
  "tsconfig.json",
  ".eslintrc",
  ".eslintrc.js",
  ".eslintrc.json",
  "build.gradle",
  "pom.xml",
  "requirements.txt",
  "pyproject.toml"
] as const;

const FILE_PATTERN_MAP = {
  hasTest: ["__tests__", ".spec.ts", ".test.ts", ".spec.js", ".test.js", "src/test/", "jest.config"],
  hasLint: [".eslintrc", ".eslintrc.js", ".eslintrc.json"],
  hasDocker: ["Dockerfile", "docker-compose.yml"],
  hasCiCd: [".github/workflows"]
} as const;

interface GitHubContentFileResponse {
  type: "file";
  encoding: string;
  content: string;
}

interface RepoFileContent {
  path: string;
  content: string;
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

function pickAnalysisTargetRepos(repositories: GitHubRepository[]) {
  return repositories
    .filter((repo) => !repo.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, MAX_ANALYZED_REPOS);
}

function decodeBase64(content: string) {
  return Buffer.from(content.replace(/\n/g, ""), "base64").toString("utf8");
}

async function fetchRepoFile(owner: string, repo: string, path: string): Promise<RepoFileContent | null> {
  const response = await fetch(
    `${GITHUB_API_BASE_URL}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path).replace(/%2F/g, "/")}`,
    {
      headers: createGitHubHeaders()
    }
  );

  if (response.status === 404) {
    return null;
  }

  if (response.status === 403 || response.status === 429) {
    throw new Error(`GitHub Contents API 요청 제한이 발생했습니다: ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(`GitHub Contents API 요청 실패: ${response.status}`);
  }

  const data = (await response.json()) as GitHubContentFileResponse | GitHubContentFileResponse[];

  if (Array.isArray(data) || data.type !== "file" || data.encoding !== "base64") {
    return null;
  }

  return {
    path,
    content: decodeBase64(data.content)
  };
}

function hasPattern(files: RepoFileContent[], patterns: readonly string[]) {
  return files.some((file) => patterns.some((pattern) => file.path.includes(pattern) || file.content.includes(pattern)));
}

async function analyzeRepoFiles(owner: string, repo: GitHubRepository): Promise<RepoFileAnalysis> {
  const fileResults = await Promise.allSettled(TARGET_FILES.map((path) => fetchRepoFile(owner, repo.name, path)));
  const rateLimitError = fileResults.find(
    (result) => result.status === "rejected" && result.reason instanceof Error && result.reason.message.includes("요청 제한")
  );

  if (rateLimitError?.status === "rejected") {
    throw rateLimitError.reason;
  }

  const files = fileResults
    .filter((result): result is PromiseFulfilledResult<RepoFileContent | null> => result.status === "fulfilled")
    .map((result) => result.value)
    .filter((file): file is RepoFileContent => Boolean(file));
  const detectedStacks = files.flatMap((file) => detectStackFromFiles(file.path, file.content));

  return {
    repoName: repo.name,
    detectedStacks: [...new Set(detectedStacks)],
    hasTest: hasPattern(files, FILE_PATTERN_MAP.hasTest),
    hasLint: hasPattern(files, FILE_PATTERN_MAP.hasLint),
    hasDocker: hasPattern(files, FILE_PATTERN_MAP.hasDocker),
    hasCiCd: hasPattern(files, FILE_PATTERN_MAP.hasCiCd)
  };
}

export async function fetchRepoFileAnalysis(owner: string, repositories: GitHubRepository[]): Promise<CandidateFileAnalysis> {
  const targetRepos = pickAnalysisTargetRepos(repositories);

  if (targetRepos.length === 0) {
    return {
      repos: [],
      allDetectedStacks: []
    };
  }

  const repoResults = await Promise.allSettled(targetRepos.map((repo) => analyzeRepoFiles(owner, repo)));
  const rateLimitError = repoResults.find(
    (result) => result.status === "rejected" && result.reason instanceof Error && result.reason.message.includes("요청 제한")
  );

  if (rateLimitError?.status === "rejected") {
    throw rateLimitError.reason;
  }

  const repos = repoResults
    .filter((result): result is PromiseFulfilledResult<RepoFileAnalysis> => result.status === "fulfilled")
    .map((result) => result.value);

  return {
    repos,
    allDetectedStacks: [...new Set(repos.flatMap((repo) => repo.detectedStacks))]
  };
}
