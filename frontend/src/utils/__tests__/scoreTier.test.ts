import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getScoreTier } from "../scoretier"

const cases = [
  { score: 100, label: "적합", color: "#00C471" },
  { score: 80, label: "적합", color: "#00C471" },
  { score: 79, label: "양호", color: "#F5C842" },
  { score: 60, label: "양호", color: "#F5C842" },
  { score: 59, label: "검토 추천", color: "#F9A825" },
  { score: 40, label: "검토 추천", color: "#F9A825" },
  { score: 39, label: "부적합", color: "#F04452" },
  { score: 0, label: "부적합", color: "#F04452" }
] as const

describe("getScoreTier", () => {
  for (const item of cases) {
    it(`${item.score}점은 ${item.label} tier를 반환한다`, () => {
      const tier = getScoreTier(item.score)

      assert.equal(tier.label, item.label)
      assert.equal(tier.color, item.color)
    })
  }
})
