import type { ProjectAnalysis, ProjectAnalyzeRequest } from "../types/analysis.types.js";

function createRoleSkillSets(request: ProjectAnalyzeRequest) {
  if (request.roleSkillSets && request.roleSkillSets.length > 0) {
    return request.roleSkillSets.map((roleSkillSet) => ({
      role: roleSkillSet.role,
      techStack: [...new Set(roleSkillSet.techStack.filter(Boolean))]
    }));
  }

  return [
    {
      role: request.role,
      techStack: [...new Set(request.techStacks.filter(Boolean))]
    }
  ];
}

// 실제 AI API 연결 전까지 프로젝트 분석 결과를 고정 규칙 기반으로 반환합니다.
export function analyzeProjectMock(request: ProjectAnalyzeRequest): ProjectAnalysis {
  const roleSkillSets = createRoleSkillSets(request);
  const stacks = request.techStacks.length > 0 ? request.techStacks : roleSkillSets.flatMap((item) => item.techStack);
  const normalizedStacks = stacks.length > 0 ? stacks : ["React", "Node.js"];
  const hasBackend = normalizedStacks.some((stack) => /spring|node|express|nest|mysql/i.test(stack));

  return {
    projectType: "웹 서비스",
    difficulty: hasBackend ? "중급" : "초중급",
    recommendedTeam: hasBackend ? ["Frontend 1명", "Backend 1명"] : ["Frontend 1명", "기획/디자인 1명"],
    requiredStacks: [...new Set([...normalizedStacks, hasBackend ? "MySQL" : "REST API"])],
    requiredExperience: [
      `${normalizedStacks[0] ?? "주요 기술"} 경험 3~6개월`,
      "GitHub 기반 협업 경험",
      `예상 개발 기간 ${request.duration || "8~12주"}를 소화할 수 있는 일정 관리 경험`
    ],
    roleSkillSets
  };
}
