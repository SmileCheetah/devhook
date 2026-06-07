import type { CandidateAnalysis } from "@/lib/analysis-types"
import { getCandidateDisplayRole, normalizeCandidateRole } from "./candidateRole"

function normalize(value: string) {
  return value.trim().toLowerCase()
}

export function filterCandidatesByRole(candidates: CandidateAnalysis[], role: string): CandidateAnalysis[] {
  if (!role.trim() || normalize(role) === "전체") {
    return candidates
  }

  const selectedRole = normalizeCandidateRole(role)

  if (selectedRole === "기타") {
    return candidates
  }

  return candidates.filter((candidate) => getCandidateDisplayRole(candidate) === selectedRole)
}
