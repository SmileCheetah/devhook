import type { CandidateAnalysis, RoleSkillSet } from "@/lib/analysis-types"
import { getCandidateDisplayRole, KNOWN_ROLE_LABELS, normalizeCandidateRole } from "./candidateRole"

export interface CandidateGroup {
  role: string
  candidates: CandidateAnalysis[]
}

export function groupCandidatesByRole(
  candidates: CandidateAnalysis[],
  roleSkillSets: RoleSkillSet[] = [],
): CandidateGroup[] {
  const definedRoles = roleSkillSets
    .map((roleSkillSet) => normalizeCandidateRole(roleSkillSet.role))
    .filter((role) => role !== "기타")
  const groups = new Map<string, CandidateAnalysis[]>()

  for (const role of definedRoles) {
    groups.set(role, [])
  }

  for (const role of KNOWN_ROLE_LABELS) {
    if (!groups.has(role)) {
      groups.set(role, [])
    }
  }

  groups.set("기타", [])

  for (const candidate of candidates) {
    const role = getCandidateDisplayRole(candidate)
    const groupKey = groups.has(role) ? role : "기타"
    groups.get(groupKey)?.push(candidate)
  }

  return [...groups.entries()]
    .map(([role, groupCandidates]) => ({
      role,
      candidates: [...groupCandidates].sort((a, b) => b.devHookScore - a.devHookScore)
    }))
    .filter((group) => group.candidates.length > 0)
}
