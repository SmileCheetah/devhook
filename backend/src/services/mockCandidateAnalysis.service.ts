import type { CandidateAnalysis, CandidateAnalyzeRequest } from "../types/analysis.types.js";

function getUsername(githubUrl: string): string {
  const segments = githubUrl.replace(/\/$/, "").split("/");
  return segments[segments.length - 1] || "unknown";
}

// 실제 GitHub/API 분석 전까지 URL과 프로젝트 기술 스택을 기반으로 더미 점수를 반환합니다.
export function analyzeCandidateMock(request: CandidateAnalyzeRequest): CandidateAnalysis {
  const username = getUsername(request.githubUrl);
  const stackBonus = Math.min(request.projectStacks.length * 4, 12);
  const seed = username.length % 10;

  const scores = {
    skillMatch: Math.min(78 + stackBonus + seed, 96),
    projectFit: 74 + seed,
    repositoryQuality: 80 + Math.floor(seed / 2),
    activity: 76 + seed,
    starBonus: seed > 6 ? 1 : 0
  };

  const devHookScore = Math.round(
    scores.skillMatch * 0.35 +
      scores.projectFit * 0.3 +
      scores.repositoryQuality * 0.2 +
      scores.activity * 0.15 +
      scores.starBonus
  );

  return {
    username,
    githubUrl: request.githubUrl,
    role: request.targetRole ?? "지원자",
    devHookScore,
    scores,
    summary: `${username} 지원자는 프로젝트 요구 기술과 일부 일치하며, 최근 활동성과 저장소 경험이 균형 있게 확인됩니다.`,
    reasons: [
      `${request.projectStacks.join(", ") || "요구 기술"} 기반 프로젝트에 투입 가능한 후보로 분류됩니다.`,
      "최근 개발 활동이 존재하는 것으로 가정한 mock 분석 결과입니다.",
      "Repository Quality와 Activity가 안정적인 편이라 협업 후보로 검토할 수 있습니다."
    ]
  };
}
