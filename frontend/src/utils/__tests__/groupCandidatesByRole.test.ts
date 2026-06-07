import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { CandidateAnalysis, RoleSkillSet } from "@/lib/analysis-types"
import { groupCandidatesByRole } from "../groupCandidatesByRole"

function createCandidate(
  username: string,
  role: string,
  devHookScore: number,
  targetRole = role,
): CandidateAnalysis {
  return {
    username,
    githubUrl: `https://github.com/${username}`,
    role,
    targetRole,
    devHookScore,
    scores: {
      skillMatch: devHookScore,
      activity: devHookScore,
      repoPower: devHookScore,
      consistency: devHookScore
    },
    summary: "",
    reasons: []
  }
}

const roleSkillSets: RoleSkillSet[] = [
  { role: "Frontend", techStack: ["React"] },
  { role: "Backend", techStack: ["Spring Boot"] }
]

describe("groupCandidatesByRole", () => {
  it("프로젝트 역할 순서대로 지원자를 그룹핑한다", () => {
    const groups = groupCandidatesByRole(
      [
        createCandidate("backend-a", "Backend", 70),
        createCandidate("frontend-a", "Frontend", 90)
      ],
      roleSkillSets
    )

    assert.deepEqual(groups.map((group) => group.role), ["Frontend", "Backend"])
  })

  it("그룹 내부는 DevHook Score 내림차순으로 정렬한다", () => {
    const groups = groupCandidatesByRole(
      [
        createCandidate("frontend-low", "Frontend", 60),
        createCandidate("frontend-high", "Frontend", 88)
      ],
      roleSkillSets
    )

    assert.deepEqual(groups[0]?.candidates.map((candidate) => candidate.username), ["frontend-high", "frontend-low"])
  })

  it("정의되지 않은 역할은 기타 그룹으로 분류한다", () => {
    const groups = groupCandidatesByRole([createCandidate("pm-a", "PM", 75)], roleSkillSets)

    assert.equal(groups[0]?.role, "기타")
  })

  it("targetRole을 role보다 우선해서 그룹핑한다", () => {
    const groups = groupCandidatesByRole([createCandidate("backend-a", "Frontend", 82, "Backend")], roleSkillSets)

    assert.equal(groups[0]?.role, "Backend")
    assert.equal(groups[0]?.candidates[0]?.username, "backend-a")
  })

  it("백엔드 역할 alias를 Backend 그룹으로 정규화한다", () => {
    const groups = groupCandidatesByRole(
      [
        createCandidate("backend-a", "Back-end", 82),
        createCandidate("backend-b", "Node.js", 78),
        createCandidate("backend-c", "백엔드", 75),
      ],
      roleSkillSets
    )

    const backendGroup = groups.find((group) => group.role === "Backend")

    assert.equal(backendGroup?.candidates.length, 3)
  })

  it("프론트엔드 역할 alias를 Frontend 그룹으로 정규화한다", () => {
    const groups = groupCandidatesByRole(
      [
        createCandidate("frontend-a", "프론트엔드", 82),
        createCandidate("frontend-b", "React Native", 78),
      ],
      roleSkillSets
    )

    const frontendGroup = groups.find((group) => group.role === "Frontend")

    assert.equal(frontendGroup?.candidates.length, 2)
  })
})
