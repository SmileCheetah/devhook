import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateActivityScore } from "../activityScore.js";
import type { ContributionData, ContributionWindows } from "../../../types/github.js";

const emptyContribution: ContributionData = {
  commits: 0,
  pullRequests: 0,
  reviews: 0,
  issues: 0
};

function createWindows(overrides: Partial<ContributionWindows> = {}): ContributionWindows {
  return {
    recent: emptyContribution,
    mid: emptyContribution,
    longterm: emptyContribution,
    ...overrides
  };
}

describe("calculateActivityScore", () => {
  it("모든 윈도우가 0일 때 20점을 반환한다", () => {
    assert.equal(calculateActivityScore(createWindows()), 20);
  });

  it("최근 30일만 활발하고 나머지가 0이면 중간 점수 범위를 반환한다", () => {
    const score = calculateActivityScore(
      createWindows({
        recent: {
          commits: 40,
          pullRequests: 5,
          reviews: 4,
          issues: 2
        }
      })
    );

    assert.ok(score >= 45);
    assert.ok(score <= 70);
  });

  it("세 윈도우 모두 활발하면 80점 이상을 반환한다", () => {
    const activeContribution: ContributionData = {
      commits: 80,
      pullRequests: 20,
      reviews: 20,
      issues: 10
    };

    const score = calculateActivityScore(
      createWindows({
        recent: activeContribution,
        mid: activeContribution,
        longterm: activeContribution
      })
    );

    assert.ok(score >= 80);
  });

  it("PR과 리뷰가 많을 때 커밋만 많을 때보다 점수가 높다", () => {
    const commitOnlyScore = calculateActivityScore(
      createWindows({
        recent: {
          commits: 30,
          pullRequests: 0,
          reviews: 0,
          issues: 0
        }
      })
    );
    const collaborationScore = calculateActivityScore(
      createWindows({
        recent: {
          commits: 10,
          pullRequests: 10,
          reviews: 10,
          issues: 0
        }
      })
    );

    assert.ok(collaborationScore > commitOnlyScore);
  });

  it("결과가 항상 0~100 범위 안에 있다", () => {
    const score = calculateActivityScore(
      createWindows({
        recent: {
          commits: 10000,
          pullRequests: 10000,
          reviews: 10000,
          issues: 10000
        },
        mid: {
          commits: 10000,
          pullRequests: 10000,
          reviews: 10000,
          issues: 10000
        },
        longterm: {
          commits: 10000,
          pullRequests: 10000,
          reviews: 10000,
          issues: 10000
        }
      })
    );

    assert.ok(score >= 0);
    assert.ok(score <= 100);
  });
});
