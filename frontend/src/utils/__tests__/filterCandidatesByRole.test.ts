import assert from "node:assert/strict"
import { describe, it } from "node:test"

import type { CandidateAnalysis } from "@/lib/analysis-types"
import { filterCandidatesByRole } from "../filterCandidatesByRole"

function createCandidate(username: string, role: string, targetRole = role): CandidateAnalysis {
  return {
    username,
    githubUrl: `https://github.com/${username}`,
    role,
    targetRole,
    devHookScore: 70,
    scores: {
      skillMatch: 70,
      activity: 70,
      repoPower: 70,
      consistency: 70
    },
    summary: "",
    reasons: [],
    improvements: []
  }
}

describe("filterCandidatesByRole", () => {
  const candidates = [
    createCandidate("frontend-a", "Frontend"),
    createCandidate("backend-a", "Backend"),
    createCandidate("backend-b", "backend")
  ]

  it("선택한 역할의 지원자만 반환한다", () => {
    const result = filterCandidatesByRole(candidates, "Backend")

    assert.deepEqual(result.map((candidate) => candidate.username), ["backend-a", "backend-b"])
  })

  it("대소문자와 앞뒤 공백을 정규화한다", () => {
    const result = filterCandidatesByRole(candidates, " backend ")

    assert.equal(result.length, 2)
  })

  it("빈 문자열이나 전체가 들어오면 전체 후보를 반환한다", () => {
    assert.equal(filterCandidatesByRole(candidates, "").length, 3)
    assert.equal(filterCandidatesByRole(candidates, "전체").length, 3)
  })

  it("targetRole을 role보다 우선해서 필터링한다", () => {
    const mixedCandidates = [createCandidate("backend-a", "Frontend", "Backend")]
    const result = filterCandidatesByRole(mixedCandidates, "Backend")

    assert.deepEqual(result.map((candidate) => candidate.username), ["backend-a"])
  })

  it("역할 alias를 정규화해서 필터링한다", () => {
    const mixedCandidates = [
      createCandidate("backend-a", "Back-end"),
      createCandidate("backend-b", "Node.js"),
      createCandidate("frontend-a", "React Native"),
    ]

    assert.deepEqual(
      filterCandidatesByRole(mixedCandidates, "Backend").map((candidate) => candidate.username),
      ["backend-a", "backend-b"]
    )
    assert.deepEqual(
      filterCandidatesByRole(mixedCandidates, "Frontend").map((candidate) => candidate.username),
      ["frontend-a"]
    )
  })
})
