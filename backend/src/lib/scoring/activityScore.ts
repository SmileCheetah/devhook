import type { ContributionData, ContributionWindows } from "../../types/github.js";

const ACTIVITY_WINDOWS = {
  recent: { weight: 0.5 },
  mid: { weight: 0.3 },
  longterm: { weight: 0.2 }
} as const;

const CONTRIBUTION_WEIGHTS = {
  commit: 1.0,
  pullRequest: 1.5,
  review: 1.2,
  issue: 0.7
} as const;

function getWeightedCount(contributions: ContributionData) {
  return (
    contributions.commits * CONTRIBUTION_WEIGHTS.commit +
    contributions.pullRequests * CONTRIBUTION_WEIGHTS.pullRequest +
    contributions.reviews * CONTRIBUTION_WEIGHTS.review +
    contributions.issues * CONTRIBUTION_WEIGHTS.issue
  );
}

function getWindowScore(weightedCount: number) {
  if (weightedCount === 0) return 20;
  if (weightedCount <= 5) return 40;
  if (weightedCount <= 15) return 55;
  if (weightedCount <= 30) return 68;
  if (weightedCount <= 60) return 78;
  if (weightedCount <= 100) return 87;
  return 95;
}

export function calculateActivityScore(contributions: ContributionWindows) {
  const score =
    getWindowScore(getWeightedCount(contributions.recent)) * ACTIVITY_WINDOWS.recent.weight +
    getWindowScore(getWeightedCount(contributions.mid)) * ACTIVITY_WINDOWS.mid.weight +
    getWindowScore(getWeightedCount(contributions.longterm)) * ACTIVITY_WINDOWS.longterm.weight;

  return Math.min(100, Math.round(score));
}
