import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeRepoTreePaths, calculateStructureBonus } from "../fetchRepoTree.js";

describe("fetchRepoTree structure analysis", () => {
  it("테스트, 린트, Docker, CI/CD, 계층형 구조를 감지한다", () => {
    const repo = analyzeRepoTreePaths("good-project", [
      "src/controllers/user.controller.ts",
      "src/services/user.service.ts",
      "src/repositories/user.repository.ts",
      "src/__tests__/user.service.test.ts",
      "eslint.config.js",
      "Dockerfile",
      ".github/workflows/ci.yml"
    ]);

    assert.equal(repo.hasTest, true);
    assert.equal(repo.hasLint, true);
    assert.equal(repo.hasDocker, true);
    assert.equal(repo.hasCiCd, true);
    assert.equal(repo.hasLayeredArchitecture, true);
  });

  it("구조 보너스는 최대 10점을 넘지 않는다", () => {
    const repos = [
      analyzeRepoTreePaths("repo-a", [
        "src/controllers/post.controller.ts",
        "src/services/post.service.ts",
        "src/repositories/post.repository.ts",
        "src/tests/post.test.ts",
        ".eslintrc.json",
        "docker-compose.yml",
        ".github/workflows/deploy.yml"
      ]),
      analyzeRepoTreePaths("repo-b", ["src/routes/index.ts", "src/models/post.ts", "vitest.config.ts"])
    ];

    assert.equal(calculateStructureBonus(repos), 10);
  });

  it("구조 신호가 없으면 보너스를 주지 않는다", () => {
    const repos = [analyzeRepoTreePaths("simple-project", ["index.js", "README.md"])];

    assert.equal(calculateStructureBonus(repos), 0);
  });
});
