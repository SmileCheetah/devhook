export const SCORE_TIERS = [
  {
    min: 80,
    color: "#00C471",
    lightColor: "#D9FBEA",
    gradient: "linear-gradient(135deg, #00C471, #D9FBEA)",
    label: "적합",
    badge: "green"
  },
  {
    min: 60,
    color: "#F5C842",
    lightColor: "#FFF4BF",
    gradient: "linear-gradient(135deg, #F5C842, #FFF4BF)",
    label: "양호",
    badge: "yellow"
  },
  {
    min: 40,
    color: "#F9A825",
    lightColor: "#FFE0A3",
    gradient: "linear-gradient(135deg, #F9A825, #FFE0A3)",
    label: "검토 추천",
    badge: "amber"
  },
  {
    min: 0,
    color: "#F04452",
    lightColor: "#FFD7DC",
    gradient: "linear-gradient(135deg, #F04452, #FFD7DC)",
    label: "부적합",
    badge: "red"
  }
] as const

export type ScoreTier = typeof SCORE_TIERS[number]
