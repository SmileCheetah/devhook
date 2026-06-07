import { AMBIGUOUS_LANGUAGES, POSITION_LANGUAGE_MAP, type Position } from "../../constants/positionLanguageMap.js";
import type { CommitContribution, PositionFilterResult, RepoLanguageFilter } from "../../types/github.js";
import type { GitHubRepository } from "../../services/githubClient.service.js";

const GITHUB_API_BASE_URL = "https://api.github.com";
const MAX_ANALYZED_REPOS = 5;
const MAX_COMMITS_PER_REPO = 10;

const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  ".tsx": "TypeScript",
  ".ts": "TypeScript",
  ".jsx": "JavaScript",
  ".js": "JavaScript",
  ".vue": "Vue",
  ".css": "CSS",
  ".scss": "SCSS",
  ".html": "HTML",
  ".java": "Java",
  ".kt": "Kotlin",
  ".py": "Python",
  ".go": "Go",
  ".rs": "Rust",
  ".cs": "C#",
  ".php": "PHP"
};

interface GitHubCommitListItem {
  sha: string;
}

interface GitHubCommitFile {
  filename: string;
  additions: number;
  deletions: number;
}

interface GitHubCommitDetail {
  files?: GitHubCommitFile[];
}

interface RepoCommitAnalysis {
  contribution: CommitContribution;
  files: GitHubCommitFile[];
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

function pickContributorTargetRepos(repositories: GitHubRepository[]) {
  return repositories
    .filter((repo) => !repo.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, MAX_ANALYZED_REPOS);
}

function isPosition(value: string | undefined): value is Position {
  return value === "Frontend" || value === "Backend";
}

function getFileExtension(filename: string) {
  const lowerFilename = filename.toLowerCase();
  const matchedExtension = Object.keys(EXTENSION_LANGUAGE_MAP)
    .sort((a, b) => b.length - a.length)
    .find((extension) => lowerFilename.endsWith(extension));

  return matchedExtension ?? "";
}

function getLanguageFromFilename(filename: string) {
  return EXTENSION_LANGUAGE_MAP[getFileExtension(filename)] ?? null;
}

function getDominantLanguages(files: GitHubCommitFile[]) {
  const languageWeights = new Map<string, number>();

  for (const file of files) {
    const language = getLanguageFromFilename(file.filename);

    if (!language) continue;

    languageWeights.set(language, (languageWeights.get(language) ?? 0) + file.additions + file.deletions);
  }

  return [...languageWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([language]) => language);
}

function repoKeywordText(repo: GitHubRepository) {
  return [repo.name, repo.description ?? "", ...(repo.topics ?? [])].join(" ").toLowerCase();
}

function hasPositionKeyword(repo: GitHubRepository, position: Position) {
  const text = repoKeywordText(repo);

  return POSITION_LANGUAGE_MAP[position].stackKeywords.some((keyword) => text.includes(keyword));
}

function hasPositionExtension(files: GitHubCommitFile[], position: Position) {
  const extensions = POSITION_LANGUAGE_MAP[position].extensions;

  return files.some((file) => extensions.some((extension) => file.filename.toLowerCase().endsWith(extension)));
}

function isAmbiguousLanguage(language: string) {
  return AMBIGUOUS_LANGUAGES.some((ambiguousLanguage) => ambiguousLanguage === language);
}

export function analyzeRepoByPosition(
  repo: GitHubRepository,
  contribution: CommitContribution,
  files: GitHubCommitFile[],
  position?: string
): RepoLanguageFilter {
  const dominantLanguages = getDominantLanguages(files);

  if (contribution.commits === 0) {
    return {
      repoName: repo.name,
      dominantLanguages,
      isRelevant: false,
      filteredReason: "지원자의 커밋 기여가 확인되지 않았습니다."
    };
  }

  if (!position || !isPosition(position)) {
    return {
      repoName: repo.name,
      dominantLanguages,
      isRelevant: true
    };
  }

  const positionLanguages: readonly string[] = POSITION_LANGUAGE_MAP[position].languages;
  const hasDirectLanguageMatch = dominantLanguages.some(
    (language) => positionLanguages.includes(language) && !isAmbiguousLanguage(language)
  );
  const hasAmbiguousLanguageMatch =
    dominantLanguages.some(isAmbiguousLanguage) && (hasPositionExtension(files, position) || hasPositionKeyword(repo, position));
  const isRelevant = hasDirectLanguageMatch || hasAmbiguousLanguageMatch;

  return {
    repoName: repo.name,
    dominantLanguages,
    isRelevant,
    filteredReason: isRelevant ? undefined : `${position} 포지션과 연결되는 커밋 언어 근거가 부족합니다.`
  };
}

async function fetchGitHub<T>(path: string): Promise<T | null> {
  const response = await fetch(`${GITHUB_API_BASE_URL}${path}`, {
    headers: createGitHubHeaders()
  });

  if (response.status === 404 || response.status === 409) {
    return null;
  }

  if (response.status === 403 || response.status === 429) {
    throw new Error(`GitHub Commit API 요청 제한이 발생했습니다: ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(`GitHub Commit API 요청 실패: ${response.status}`);
  }

  return (await response.json()) as T;
}

async function fetchRepoCommitAnalysis(owner: string, repo: GitHubRepository): Promise<RepoCommitAnalysis> {
  const commits =
    (await fetchGitHub<GitHubCommitListItem[]>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/commits?author=${encodeURIComponent(owner)}&per_page=${MAX_COMMITS_PER_REPO}`
    )) ?? [];
  const commitDetails = await Promise.allSettled(
    commits.map((commit) =>
      fetchGitHub<GitHubCommitDetail>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo.name)}/commits/${encodeURIComponent(commit.sha)}`
      )
    )
  );
  const rateLimitError = commitDetails.find(
    (result) => result.status === "rejected" && result.reason instanceof Error && result.reason.message.includes("요청 제한")
  );

  if (rateLimitError?.status === "rejected") {
    throw rateLimitError.reason;
  }

  const files = commitDetails
    .filter((result): result is PromiseFulfilledResult<GitHubCommitDetail | null> => result.status === "fulfilled")
    .flatMap((result) => result.value?.files ?? []);

  return {
    contribution: {
      repoName: repo.name,
      additions: files.reduce((sum, file) => sum + file.additions, 0),
      deletions: files.reduce((sum, file) => sum + file.deletions, 0),
      commits: commits.length
    },
    files
  };
}

export async function fetchContributorPositionAnalysis(
  owner: string,
  repositories: GitHubRepository[],
  position?: string
): Promise<PositionFilterResult> {
  const targetRepos = pickContributorTargetRepos(repositories);

  if (targetRepos.length === 0) {
    return {
      relevantRepos: [],
      filteredRepos: [],
      detectedByPosition: []
    };
  }

  const repoResults = await Promise.allSettled(targetRepos.map((repo) => fetchRepoCommitAnalysis(owner, repo)));
  const rateLimitError = repoResults.find(
    (result) => result.status === "rejected" && result.reason instanceof Error && result.reason.message.includes("요청 제한")
  );

  if (rateLimitError?.status === "rejected") {
    throw rateLimitError.reason;
  }

  const filters = repoResults
    .map((result, index) => ({ result, repo: targetRepos[index] }))
    .filter(
      (entry): entry is { result: PromiseFulfilledResult<RepoCommitAnalysis>; repo: GitHubRepository } =>
        entry.result.status === "fulfilled"
    )
    .map(({ result, repo }) => analyzeRepoByPosition(repo, result.value.contribution, result.value.files, position));
  const relevantRepos = filters.filter((repo) => repo.isRelevant);
  const filteredRepos = filters.filter((repo) => !repo.isRelevant);

  return {
    relevantRepos,
    filteredRepos,
    detectedByPosition: [...new Set(relevantRepos.flatMap((repo) => repo.dominantLanguages))]
  };
}
