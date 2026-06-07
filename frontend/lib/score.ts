import { getScoreTier } from "@/utils/scoretier"

const badgeClasses = {
  green: "text-emerald-800 bg-emerald-50 ring-1 ring-emerald-100",
  yellow: "text-yellow-900 bg-yellow-100 ring-1 ring-yellow-200",
  amber: "text-amber-900 bg-amber-100 ring-1 ring-amber-200",
  red: "text-red-800 bg-red-50 ring-1 ring-red-100"
} as const

const accentClasses = {
  green: "from-emerald-50 to-green-100 text-emerald-800",
  yellow: "from-yellow-50 to-yellow-100 text-yellow-900",
  amber: "from-amber-50 to-orange-100 text-amber-900",
  red: "from-red-50 to-rose-100 text-red-800"
} as const

const borderClasses = {
  green: "border-emerald-200",
  yellow: "border-yellow-200",
  amber: "border-amber-200",
  red: "border-red-200"
} as const

export function getScoreLabel(score: number) {
  return getScoreTier(score).label
}

export function getScoreColor(score: number) {
  return badgeClasses[getScoreTier(score).badge]
}

export function getScoreBarColor(score: number) {
  return getScoreTier(score).color
}

export function getScoreGradient(score: number) {
  return getScoreTier(score).gradient
}

export function getScoreAccent(score: number) {
  return accentClasses[getScoreTier(score).badge]
}

export function getScoreBorderColor(score: number) {
  return borderClasses[getScoreTier(score).badge]
}
