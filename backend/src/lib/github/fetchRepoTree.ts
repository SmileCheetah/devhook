import type { CandidateTreeAnalysis, RepoTreeAnalysis } from "../../types/github.js";
import type { GitHubRepository } from "../../services/githubClient.service.js";

const GITHUB_API_BASE_URL = "https://api.github.com";
const MAX_ANALYZED_REPOS = 5;
const MAX_STRUCTURE_BONUS = 10;

const STRUCTURE_BONUS = {
  test: 3,
  lint: 2,
  docker: 2,
  ciCd: 2,
  layeredArchitecture: 1
} as const;

interface GitHubTreeResponse {
  tree: {
    path: string;
    type: string;
  }[];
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

function pickTreeTargetRepos(repositories: GitHubRepository[]) {
  return repositories
    .filter((repo) => !repo.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, MAX_ANALYZED_REPOS);
}

function normalizePath(path: string) {
  return path.toLowerCase();
}

function hasAnyPath(paths: string[], patterns: readonly string[]) {
  return paths.some((path) => patterns.some((pattern) => path.includes(pattern)));
}

function hasLayeredArchitecture(paths: string[]) {
  const layerPatterns = ["controller", "service", "repository", "route", "model", "dto", "entity"];
  const matchedLayers = new Set<string>();

  for (const path of paths) {
    const matchedLayer = layerPatterns.find((layer) => path.includes(layer));

    if (matchedLayer) {
      matchedLayers.add(matchedLayer);
    }
  }

  return matchedLayers.size >= 3;
}

export function analyzeRepoTreePaths(repoName: string, rawPaths: string[]): RepoTreeAnalysis {
  const paths = rawPaths.map(normalizePath);

  return {
    repoName,
    hasTest: hasAnyPath(paths, [
      "__tests__",
      "/test/",
      "/tests/",
      "src/test/",
      ".spec.",
      ".test.",
      "jest.config",
      "vitest.config"
    ]),
    hasLint: hasAnyPath(paths, ["eslint.config", ".eslintrc", "biome.json", ".prettierrc"]),
    hasDocker: hasAnyPath(paths, ["dockerfile", "docker-compose"]),
    hasCiCd: hasAnyPath(paths, [".github/workflows", ".gitlab-ci", "jenkinsfile"]),
    hasLayeredArchitecture: hasLayeredArchitecture(paths)
  };
}

function getStructureSignals(repos: RepoTreeAnalysis[]) {
  const signals: string[] = [];

  if (repos.some((repo) => repo.hasTest)) signals.push("테스트 구조");
  if (repos.some((repo) => repo.hasLint)) signals.push("린트/포맷 설정");
  if (repos.some((repo) => repo.hasDocker)) signals.push("Docker 환경");
  if (repos.some((repo) => repo.hasCiCd)) signals.push("CI/CD 설정");
  if (repos.some((repo) => repo.hasLayeredArchitecture)) signals.push("계층형 아키텍처");

  return signals;
}

export function calculateStructureBonus(repos: RepoTreeAnalysis[]) {
  const bonus =
    (repos.some((repo) => repo.hasTest) ? STRUCTURE_BONUS.test : 0) +
    (repos.some((repo) => repo.hasLint) ? STRUCTURE_BONUS.lint : 0) +
    (repos.some((repo) => repo.hasDocker) ? STRUCTURE_BONUS.docker : 0) +
    (repos.some((repo) => repo.hasCiCd) ? STRUCTURE_BONUS.ciCd : 0) +
    (repos.some((repo) => repo.hasLayeredArchitecture) ? STRUCTURE_BONUS.layeredArchitecture : 0);

  return Math.min(bonus, MAX_STRUCTURE_BONUS);
}

async function fetchRepoTree(owner: string, repo: GitHubRepository): Promise<RepoTreeAnalysis> {
  const branch = repo.default_branch || "main";
  const response = await fetch(
    `${GITHUB_API_BASE_URL}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    {
      headers: createGitHubHeaders()
    }
  );

  if (response.status === 403 || response.status === 429) {
    throw new Error(`GitHub Trees API 요청 제한이 발생했습니다: ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(`GitHub Trees API 요청 실패: ${response.status}`);
  }

  const data = (await response.json()) as GitHubTreeResponse;
  const paths = data.tree.filter((entry) => entry.type === "blob" || entry.type === "tree").map((entry) => entry.path);

  return analyzeRepoTreePaths(repo.name, paths);
}

export async function fetchRepoTreeAnalysis(owner: string, repositories: GitHubRepository[]): Promise<CandidateTreeAnalysis> {
  const targetRepos = pickTreeTargetRepos(repositories);

  if (targetRepos.length === 0) {
    return {
      repos: [],
      structureBonus: 0,
      structureSignals: []
    };
  }

  const repoResults = await Promise.allSettled(targetRepos.map((repo) => fetchRepoTree(owner, repo)));
  const rateLimitError = repoResults.find(
    (result) => result.status === "rejected" && result.reason instanceof Error && result.reason.message.includes("요청 제한")
  );

  if (rateLimitError?.status === "rejected") {
    throw rateLimitError.reason;
  }

  const repos = repoResults
    .filter((result): result is PromiseFulfilledResult<RepoTreeAnalysis> => result.status === "fulfilled")
    .map((result) => result.value);

  return {
    repos,
    structureBonus: calculateStructureBonus(repos),
    structureSignals: getStructureSignals(repos)
  };
}
