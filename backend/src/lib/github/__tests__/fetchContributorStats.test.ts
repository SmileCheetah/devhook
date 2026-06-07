import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeRepoByPosition } from "../fetchContributorStats.js";
import type { CommitContribution } from "../../../types/github.js";
import type { GitHubRepository } from "../../../services/githubClient.service.js";

function createRepo(name: string, description: string | null = null): GitHubRepository {
  return {
    name,
    html_url: `https://github.com/example/${name}`,
    description,
    language: null,
    stargazers_count: 0,
    forks_count: 0,
    size: 100,
    topics: [],
    updated_at: new Date().toISOString(),
    pushed_at: new Date().toISOString(),
    fork: false,
    archived: false
  };
}

function createContribution(repoName: string): CommitContribution {
  return {
    repoName,
    additions: 30,
    deletions: 5,
    commits: 2
  };
}

describe("analyzeRepoByPosition", () => {
  it("지원자가 수정한 tsx/jsx 파일이 있으면 Frontend 관련 repo로 분류한다", () => {
    const result = analyzeRepoByPosition(
      createRepo("travel-web"),
      createContribution("travel-web"),
      [
        { filename: "src/pages/index.tsx", additions: 20, deletions: 3 },
        { filename: "src/components/Card.jsx", additions: 10, deletions: 2 }
      ],
      "Frontend"
    );

    assert.equal(result.isRelevant, true);
    assert.deepEqual(result.dominantLanguages, ["TypeScript", "JavaScript"]);
  });

  it("지원자가 수정한 java 파일이 있으면 Backend 관련 repo로 분류한다", () => {
    const result = analyzeRepoByPosition(
      createRepo("travel-api"),
      createContribution("travel-api"),
      [{ filename: "src/main/java/com/devhook/PostController.java", additions: 40, deletions: 4 }],
      "Backend"
    );

    assert.equal(result.isRelevant, true);
    assert.deepEqual(result.dominantLanguages, ["Java"]);
  });

  it("Backend 포지션에서 css만 수정한 repo는 제외한다", () => {
    const result = analyzeRepoByPosition(
      createRepo("landing-page"),
      createContribution("landing-page"),
      [{ filename: "src/styles/home.css", additions: 50, deletions: 2 }],
      "Backend"
    );

    assert.equal(result.isRelevant, false);
    assert.equal(result.filteredReason, "Backend 포지션과 연결되는 커밋 언어 근거가 부족합니다.");
  });

  it("지원자 커밋이 없으면 포지션 관련 repo에서 제외한다", () => {
    const result = analyzeRepoByPosition(
      createRepo("team-project"),
      { repoName: "team-project", additions: 0, deletions: 0, commits: 0 },
      [],
      "Frontend"
    );

    assert.equal(result.isRelevant, false);
    assert.equal(result.filteredReason, "지원자의 커밋 기여가 확인되지 않았습니다.");
  });
});
