import type { ContributionData, ContributionWindows } from "../../types/github.js";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const DAY_IN_MS = 1000 * 60 * 60 * 24;

interface ContributionsCollectionResponse {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalPullRequestReviewContributions: number;
  totalIssueContributions: number;
}

interface GitHubGraphQLError {
  message: string;
}

interface ContributionsGraphQLResponse {
  data?: {
    user: {
      recent: ContributionsCollectionResponse;
      mid: ContributionsCollectionResponse;
      longterm: ContributionsCollectionResponse;
    } | null;
  };
  errors?: GitHubGraphQLError[];
}

const CONTRIBUTIONS_QUERY = `
  query DevHookContributions(
    $login: String!
    $to: DateTime!
    $recentFrom: DateTime!
    $midFrom: DateTime!
    $longtermFrom: DateTime!
  ) {
    user(login: $login) {
      recent: contributionsCollection(from: $recentFrom, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
      }
      mid: contributionsCollection(from: $midFrom, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
      }
      longterm: contributionsCollection(from: $longtermFrom, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
      }
    }
  }
`;

function toContributionData(data: ContributionsCollectionResponse): ContributionData {
  return {
    commits: data.totalCommitContributions,
    pullRequests: data.totalPullRequestContributions,
    reviews: data.totalPullRequestReviewContributions,
    issues: data.totalIssueContributions
  };
}

function daysAgo(days: number, now: Date) {
  return new Date(now.getTime() - days * DAY_IN_MS).toISOString();
}

function logContributionDebug(login: string, contributions: ContributionWindows) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.log(`[GitHub GraphQL] contributionsCollection 응답: ${login}`, contributions);
}

export async function fetchContributions(login: string): Promise<ContributionWindows> {
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    throw new Error("GITHUB_TOKEN이 없어 GitHub GraphQL contribution 데이터를 조회할 수 없습니다.");
  }

  const now = new Date();
  const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      query: CONTRIBUTIONS_QUERY,
      variables: {
        login,
        to: now.toISOString(),
        recentFrom: daysAgo(30, now),
        midFrom: daysAgo(90, now),
        longtermFrom: daysAgo(180, now)
      }
    })
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL API 요청 실패: ${response.status}`);
  }

  const result = (await response.json()) as ContributionsGraphQLResponse;

  if (result.errors && result.errors.length > 0) {
    throw new Error(`GitHub GraphQL API 오류: ${result.errors.map((error) => error.message).join(", ")}`);
  }

  if (!result.data?.user) {
    throw new Error(`GitHub 사용자 contribution 데이터를 찾을 수 없습니다: ${login}`);
  }

  const contributions = {
    recent: toContributionData(result.data.user.recent),
    mid: toContributionData(result.data.user.mid),
    longterm: toContributionData(result.data.user.longterm)
  };

  logContributionDebug(login, contributions);

  return contributions;
}
