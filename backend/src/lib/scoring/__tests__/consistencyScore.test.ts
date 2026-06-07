import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ContributionData, ContributionWindows } from "../../../types/github.js";
import { calculateConsistencyScore } from "../consistencyScore.js";

const emptyData: ContributionData = {
  commits: 0,
  pullRequests: 0,
  reviews: 0,
  issues: 0
};

function createWindows(overrides: Partial<ContributionWindows> = {}): ContributionWindows {
  return {
    recent: emptyData,
    mid: emptyData,
    longterm: emptyData,
    ...overrides
  };
}

describe("calculateConsistencyScore", () => {
  it("90일과 180일 기여가 모두 0이면 20점을 반환한다", () => {
    assert.equal(calculateConsistencyScore(createWindows()), 20);
  });

  it("장기 기여가 많으면 높은 점수를 반환한다", () => {
    const score = calculateConsistencyScore(
      createWindows({
        mid: { commits: 20, pullRequests: 5, reviews: 5, issues: 3 },
        longterm: { commits: 80, pullRequests: 12, reviews: 10, issues: 5 }
      })
    );

    assert.ok(score >= 80);
  });

  it("최근 30일 기여만으로는 consistency가 올라가지 않는다", () => {
    const score = calculateConsistencyScore(
      createWindows({
        recent: { commits: 100, pullRequests: 20, reviews: 20, issues: 10 }
      })
    );

    assert.equal(score, 20);
  });
});
