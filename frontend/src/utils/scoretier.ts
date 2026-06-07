import { SCORE_TIERS, type ScoreTier } from "@/constants/scoreTiers"

export function getScoreTier(score: number): ScoreTier {
  return SCORE_TIERS.find((tier) => score >= tier.min) ?? SCORE_TIERS.at(-1)!
}
