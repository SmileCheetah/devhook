import type { CandidateAnalysis } from "@/lib/analysis-types"

export const KNOWN_ROLE_LABELS = ["Frontend", "Backend", "Fullstack", "Designer", "AI/Data"] as const

export type KnownRoleLabel = (typeof KNOWN_ROLE_LABELS)[number]

const ROLE_ALIASES: Record<string, KnownRoleLabel> = {
  frontend: "Frontend",
  front: "Frontend",
  "front-end": "Frontend",
  "front end": "Frontend",
  frontendengineer: "Frontend",
  프론트엔드: "Frontend",
  react: "Frontend",
  reactnative: "Frontend",
  next: "Frontend",
  nextjs: "Frontend",
  typescript: "Frontend",
  javascript: "Frontend",

  backend: "Backend",
  "back-end": "Backend",
  "back end": "Backend",
  backendengineer: "Backend",
  백엔드: "Backend",
  node: "Backend",
  nodejs: "Backend",
  spring: "Backend",
  springboot: "Backend",
  django: "Backend",
  java: "Backend",

  fullstack: "Fullstack",
  풀스택: "Fullstack",

  designer: "Designer",
  design: "Designer",
  디자이너: "Designer",

  ai: "AI/Data",
  aidata: "AI/Data",
  data: "AI/Data",
  ml: "AI/Data",
  python: "AI/Data",
  tensorflow: "AI/Data",
}

function compactRole(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9가-힣]/g, "")
}

export function normalizeCandidateRole(value?: string | null): KnownRoleLabel | "기타" {
  if (!value?.trim()) {
    return "기타"
  }

  return ROLE_ALIASES[compactRole(value)] ?? "기타"
}

export function getCandidateDisplayRole(
  candidate: Pick<CandidateAnalysis, "targetRole" | "role">,
  fallback = "기타",
) {
  const targetRole = normalizeCandidateRole(candidate.targetRole)

  if (targetRole !== "기타") {
    return targetRole
  }

  const role = normalizeCandidateRole(candidate.role)

  if (role !== "기타") {
    return role
  }

  return fallback
}
