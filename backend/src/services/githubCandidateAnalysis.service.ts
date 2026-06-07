import type { CandidateAnalysis, CandidateAnalyzeRequest } from "../types/analysis.types.js";
import type { CandidateFileAnalysis, CandidateTreeAnalysis, ContributionWindows, PositionFilterResult } from "../types/github.js";
import { fetchContributions } from "../lib/github/fetchContributions.js";
import { fetchContributorPositionAnalysis } from "../lib/github/fetchContributorStats.js";
import { fetchRepoFileAnalysis } from "../lib/github/fetchRepoFileAnalysis.js";
import { fetchRepoTreeAnalysis } from "../lib/github/fetchRepoTree.js";
import { calculateActivityScore } from "../lib/scoring/activityScore.js";
import { generateGeminiCandidateSummary } from "./geminiSummary.service.js";
import { fetchGitHubCandidate, type GitHubRepository } from "./githubClient.service.js";

const MATCH_SCORE = {
  fromFile: 3,
  fromReadme: 1
} as const;

const stackAliases: Record<string, string[]> = {
  react: ["react", "next", "nextjs", "jsx", "tsx"],
  "react.js": ["react", "next", "nextjs", "jsx", "tsx"],
  "next.js": ["next", "nextjs", "react"],
  nextjs: ["next", "nextjs", "react"],
  spring: ["spring", "springboot", "java", "jpa"],
  "spring boot": ["spring", "springboot", "java", "jpa"],
  java: ["java", "spring"],
  node: ["node", "nodejs", "express", "javascript", "typescript"],
  "node.js": ["node", "nodejs", "express", "javascript", "typescript"],
  express: ["express", "node", "nodejs"],
  mysql: ["mysql", "sql", "database", "rdbms"],
  prisma: ["prisma", "orm", "database"],
  typescript: ["typescript", "ts", "tsx"],
  javascript: ["javascript", "js", "node"],
  python: ["python", "django", "fastapi"],
  ai: ["ai", "ml", "machinelearning", "openai", "llm"],
  data: ["data", "analytics", "python"]
};

const roleKeywords: Record<string, string[]> = {
  Frontend: ["react", "next", "nextjs", "typescript", "javascript", "html", "css", "tailwind", "ui", "frontend"],
  Backend: ["spring", "java", "node", "express", "nestjs", "mysql", "postgres", "api", "server", "backend"],
  Fullstack: ["react", "next", "node", "spring", "api", "database", "typescript", "fullstack"],
  Designer: ["figma", "design", "ui", "ux", "prototype"],
  "AI/Data": ["python", "ai", "ml", "data", "llm", "openai", "analytics"]
};

const roleTech: Record<string, string[]> = {
  Frontend: ["react", "react native", "next.js", "vue", "angular", "svelte", "typescript", "javascript", "html", "css", "tailwind css", "sass", "less", "styled-components", "redux", "mobx", "recoil", "zustand", "webpack", "babel", "vite", "graphql", "apollo"],
  Backend: ["spring", "node.js", "django", "express", "nestjs", "fastapi", "flask", "ruby on rails", "java", "python", "go", "rust", "c#", "php", "kotlin", "mysql", "postgresql", "mongodb", "redis", "kafka", "docker", "kubernetes", "aws", "gcp", "azure", "prisma", "jpa", "hibernate", "api", "server", "database", "orm"]
};
Object.keys(roleTech).forEach(key => {
  roleTech[key] = roleTech[key].map(normalize);
});

function clamp(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function repoSearchText(repo: GitHubRepository) {
  return [repo.name, repo.description ?? "", repo.language ?? "", ...(repo.topics ?? []), repo.readmeText ?? ""]
    .map(normalize)
    .join(" ");
}

function getStackKeywords(stack: string) {
  const key = normalize(stack);
  return [key, ...(stackAliases[key] ?? [])].map(normalize);
}

function getFileMatchedRepos(fileAnalysis: CandidateFileAnalysis | null, stack: string, relevantRepoNames: Set<string>) {
  const keywords = getStackKeywords(stack);

  return fileAnalysis?.repos
    .filter((repo) => relevantRepoNames.size === 0 || relevantRepoNames.has(repo.repoName))
    .filter((repo) => repo.detectedStacks.some((detectedStack) => keywords.includes(normalize(detectedStack))))
    .map((repo) => repo.repoName) ?? [];
}

function getStackEvidence(
  repositories: GitHubRepository[],
  projectStacks: string[],
  fileAnalysis: CandidateFileAnalysis | null,
  positionFilter: PositionFilterResult | null = null,
  targetRole?: string
) {
  const relevantRepoNames = new Set(positionFilter?.relevantRepos.map((repo) => repo.repoName) ?? []);
  const searchTargetRepositories = relevantRepoNames.size > 0
    ? repositories.filter((repo) => relevantRepoNames.has(repo.name))
    : repositories;
  const repoTexts = searchTargetRepositories.map((repo) => ({
    repo,
    text: repoSearchText(repo)
  }));

  const stacksForRole = (targetRole && roleTech[targetRole])
    ? projectStacks.filter(stack => {
      const stackKeywords = getStackKeywords(stack);
      const allowedTech = new Set(roleTech[targetRole]);
      return stackKeywords.some(keyword => allowedTech.has(keyword));
    })
    : projectStacks;

  return stacksForRole.map((stack) => {
    const keywords = getStackKeywords(stack);
    const readmeMatchedRepos = repoTexts
      .filter(({ text }) => keywords.some((keyword) => keyword && text.includes(keyword)))
      .sort((a, b) => b.repo.stargazers_count - a.repo.stargazers_count)
      .slice(0, 3)
      .map(({ repo }) => repo.name);
    const fileMatchedRepos = getFileMatchedRepos(fileAnalysis, stack, relevantRepoNames);
    const matchedRepos = [...new Set([...fileMatchedRepos, ...readmeMatchedRepos])].slice(0, 3);

    return {
      stack,
      repositories: matchedRepos,
      fileRepositories: fileMatchedRepos,
      readmeRepositories: readmeMatchedRepos
    };
  });
}

function getPrimaryLanguages(repositories: GitHubRepository[]) {
  const languageCount = new Map<string, number>();

  for (const repo of repositories) {
    if (!repo.language) continue;
    languageCount.set(repo.language, (languageCount.get(repo.language) ?? 0) + 1);
  }

  return [...languageCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([language]) => language);
}

function daysSince(date: string | null) {
  if (!date) return Number.POSITIVE_INFINITY;
  return (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24);
}

function calculateRoleMatch(repositories: GitHubRepository[], targetRole?: string) {
  if (!targetRole) {
    return 0.6;
  }

  const keywords = (roleKeywords[targetRole] ?? []).map(normalize);
  const repoTexts = repositories.map(repoSearchText);
  const matchedRepos = repoTexts.filter((text) => keywords.some((keyword) => keyword && text.includes(keyword))).length;

  return repositories.length === 0 ? 0 : Math.min(matchedRepos / Math.min(repositories.length, 10), 1);
}

function calculateRepoQuality(repositories: GitHubRepository[]) {
  const readmeRepos = repositories.filter((repo) => Boolean(repo.readmeText)).length;
  const describedRepos = repositories.filter((repo) => Boolean(repo.description)).length;
  const nonTinyRepos = repositories.filter((repo) => repo.size >= 30).length;
  const totalStars = repositories.reduce((sum, repo) => sum + repo.stargazers_count, 0);
  const totalForks = repositories.reduce((sum, repo) => sum + repo.forks_count, 0);

  return {
    readmeRepos,
    describedRepos,
    nonTinyRepos,
    totalStars,
    totalForks
  };
}

function tokenizeKoreanEnglishText(value: string) {
  return normalizeForText(value)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
}

function normalizeForText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, " ")
    .trim();
}

function calculateProjectFit(repositories: GitHubRepository[], projectDescription?: string, targetRole?: string) {
  const descriptionTokens = new Set(tokenizeKoreanEnglishText(projectDescription ?? ""));
  const roleTokens = new Set((targetRole ? (roleKeywords[targetRole] ?? []) : []).map(normalize));

  if (descriptionTokens.size === 0 && roleTokens.size === 0) {
    return 55;
  }

  let matchedDescriptionTokens = 0;
  let matchedRoleSignals = 0;
  let similarRepoCount = 0;

  for (const repo of repositories.slice(0, 10)) {
    const repoText = normalizeForText([repo.name, repo.description ?? "", ...(repo.topics ?? []), repo.readmeText ?? ""].join(" "));
    let repoMatchedDescription = 0;

    for (const token of descriptionTokens) {
      if (repoText.includes(token)) {
        repoMatchedDescription += 1;
      }
    }

    for (const roleToken of roleTokens) {
      if (roleToken && normalize(repoText).includes(roleToken)) {
        matchedRoleSignals += 1;
      }
    }

    if (repoMatchedDescription >= 2) {
      similarRepoCount += 1;
    }

    matchedDescriptionTokens += repoMatchedDescription;
  }

  const descriptionRatio = descriptionTokens.size === 0 ? 0.45 : Math.min(matchedDescriptionTokens / descriptionTokens.size, 1);
  const roleRatio = roleTokens.size === 0 ? 0.5 : Math.min(matchedRoleSignals / Math.min(roleTokens.size * 2, 10), 1);

  return clamp(35 + descriptionRatio * 35 + roleRatio * 20 + Math.min(similarRepoCount * 5, 10));
}

function calculateRepositoryQualityScore(
  repositories: GitHubRepository[],
  fileAnalysis: CandidateFileAnalysis | null,
  treeAnalysis: CandidateTreeAnalysis | null
) {
  const quality = calculateRepoQuality(repositories);
  const fileRepos = fileAnalysis?.repos ?? [];
  const treeRepos = treeAnalysis?.repos ?? [];
  const targetRepoCount = Math.max(Math.min(repositories.filter((repo) => !repo.fork).length, 5), 1);
  const qualitySignals = {
    tests: fileRepos.filter((repo) => repo.hasTest).length + treeRepos.filter((repo) => repo.hasTest).length,
    lint: fileRepos.filter((repo) => repo.hasLint).length + treeRepos.filter((repo) => repo.hasLint).length,
    docker: fileRepos.filter((repo) => repo.hasDocker).length + treeRepos.filter((repo) => repo.hasDocker).length,
    ciCd: fileRepos.filter((repo) => repo.hasCiCd).length + treeRepos.filter((repo) => repo.hasCiCd).length,
    layeredArchitecture: treeRepos.filter((repo) => repo.hasLayeredArchitecture).length
  };

  return clamp(
    30 +
      Math.min(quality.readmeRepos * 5, 20) +
      Math.min(quality.describedRepos * 2, 10) +
      Math.min(quality.nonTinyRepos * 2, 10) +
      Math.min(fileRepos.length * 3, 12) +
      Math.min((qualitySignals.tests / targetRepoCount) * 10, 10) +
      Math.min((qualitySignals.lint / targetRepoCount) * 8, 8) +
      Math.min((qualitySignals.docker / targetRepoCount) * 5, 5) +
      Math.min((qualitySignals.ciCd / targetRepoCount) * 5, 5) +
      Math.min(qualitySignals.layeredArchitecture * 4, 8)
  );
}

function calculateStarBonus(repositories: GitHubRepository[]) {
  const maxStars = Math.max(0, ...repositories.map((repo) => repo.stargazers_count));

  if (maxStars >= 50) return 5;
  if (maxStars >= 30) return 4;
  if (maxStars >= 10) return 3;
  if (maxStars >= 3) return 1;
  return 0;
}

function calculateScores(
  repositories: GitHubRepository[],
  projectStacks: string[],
  contributionWindows: ContributionWindows,
  targetRole?: string,
  fileAnalysis: CandidateFileAnalysis | null = null,
  treeAnalysis: CandidateTreeAnalysis | null = null,
  positionFilter: PositionFilterResult | null = null,
  projectDescription?: string
) {
  const evidence = getStackEvidence(repositories, projectStacks, fileAnalysis, positionFilter, targetRole);
  const matchedStacks = evidence.filter((item) => item.repositories.length > 0).length;
  const weightedMatchScore = evidence.reduce((sum, item) => {
    const score =
      (item.fileRepositories.length > 0 ? MATCH_SCORE.fromFile : 0) +
      (item.readmeRepositories.length > 0 ? MATCH_SCORE.fromReadme : 0);

    return sum + Math.min(score, MATCH_SCORE.fromFile);
  }, 0);
  const maxMatchScore = projectStacks.length * MATCH_SCORE.fromFile;
  const matchRatio = projectStacks.length === 0 ? 0.6 : weightedMatchScore / maxMatchScore;
  const roleMatchRatio = calculateRoleMatch(repositories, targetRole);
  const positionLanguageBonus = Math.min((positionFilter?.detectedByPosition.length ?? 0) * 2, 6);
  const lastActiveAt = repositories[0]?.pushed_at ?? repositories[0]?.updated_at ?? null;
  const recentRepos90 = repositories.filter((repo) => daysSince(repo.pushed_at ?? repo.updated_at) <= 90).length;
  const quality = calculateRepoQuality(repositories);

  const skillMatch = clamp(35 + matchRatio * 45 + roleMatchRatio * 15 + Math.min(matchedStacks * 2, 5) + positionLanguageBonus);
  const activity = calculateActivityScore(contributionWindows);
  const projectFit = calculateProjectFit(repositories, projectDescription, targetRole);
  const repositoryQuality = calculateRepositoryQualityScore(repositories, fileAnalysis, treeAnalysis);
  const starBonus = calculateStarBonus(repositories);

  return {
    scores: {
      skillMatch,
      projectFit,
      repositoryQuality,
      activity,
      starBonus
    },
    stats: {
      totalStars: quality.totalStars,
      totalForks: quality.totalForks,
      recentlyUpdatedRepos: recentRepos90,
      readmeAnalyzedRepos: quality.readmeRepos,
      fileAnalyzedRepos: fileAnalysis?.repos.length ?? 0,
      treeAnalyzedRepos: treeAnalysis?.repos.length ?? 0,
      structureBonus: treeAnalysis?.structureBonus ?? 0,
      structureSignals: treeAnalysis?.structureSignals ?? [],
      positionDetectedLanguages: positionFilter?.detectedByPosition ?? [],
      positionRelevantRepos: positionFilter?.relevantRepos.length ?? 0,
      positionFilteredRepos: positionFilter?.filteredRepos.length ?? 0,
      lastActiveAt,
      projectFit,
      repositoryQuality,
      starBonus
    },
    evidence,
    matchedStacks
  };
}

function createSummary(username: string, matchedStacks: number, projectStacks: string[], score: number, targetRole?: string) {
  const stackText = projectStacks.length > 0 ? projectStacks.join(", ") : "프로젝트 요구 기술";
  const roleText = targetRole ? `${targetRole} / ${stackText} 기준으로` : "요구 기술 기준으로";

  if (score >= 85) {
    return `${username} 지원자는 ${roleText} 일부 관련 근거가 확인되어, 우선 검토할 만한 후보입니다.`;
  }
  if (matchedStacks > 0) {
    return `${username} 지원자는 ${roleText} 일부 요구 기술과 연결되는 저장소가 확인됩니다. 적합도는 저장소 상세 리뷰와 인터뷰로 보완 검증하면 좋습니다.`;
  }
  if (projectStacks.length > 0) {
    return `${username} 지원자는 선택한 ${roleText} 직접적인 공개 근거가 부족합니다. 공개 저장소 활동은 확인되지만, 현재 입력한 요구 기술과 직접 연결되는 근거는 제한적입니다.`;
  }
  return `${username} 지원자는 공개 저장소 활동은 확인되지만, 현재 입력한 요구 기술과 직접 연결되는 근거는 제한적입니다.`;
}

function createReasons(
  repositories: GitHubRepository[],
  primaryLanguages: string[],
  evidence: { stack: string; repositories: string[]; fileRepositories?: string[] }[],
  readmeAnalyzedRepos: number,
  fileAnalysis: CandidateFileAnalysis | null,
  treeAnalysis: CandidateTreeAnalysis | null,
  positionFilter: PositionFilterResult | null
) {
  const matchedEvidence = evidence.filter((item) => item.repositories.length > 0);
  const fileDetectedStacks = fileAnalysis?.allDetectedStacks ?? [];
  const structureSignals = treeAnalysis?.structureSignals ?? [];
  const positionDetectedLanguages = positionFilter?.detectedByPosition ?? [];

  const allTechEvidence = [...new Set([...primaryLanguages, ...fileDetectedStacks])];
  const otherRoleTechFound = allTechEvidence.filter(tech => {
    const keywords = getStackKeywords(tech);
    const isMatchedInEvidence = matchedEvidence.some(e => keywords.includes(normalize(e.stack)));
    return !isMatchedInEvidence;
  });

  const reasons = [
    `공개 저장소 ${repositories.length}개, README ${readmeAnalyzedRepos}개, 설정 파일 분석 저장소 ${fileAnalysis?.repos.length ?? 0}개, 폴더 구조 분석 저장소 ${treeAnalysis?.repos.length ?? 0}개를 기준으로 분석했습니다.`,
    `주요 사용 언어는 ${primaryLanguages.join(", ") || "확인 어려움"}입니다.`
  ];

  if (fileDetectedStacks.length > 0) {
    reasons.push(`설정 파일에서 감지된 기술: ${fileDetectedStacks.slice(0, 6).join(", ")}`);
  }
  if (structureSignals.length > 0) {
    reasons.push(`구조 품질 신호: ${structureSignals.join(", ")}`);
  }
  if (positionDetectedLanguages.length > 0) {
    reasons.push(`지원자 커밋 기준 포지션 관련 언어: ${positionDetectedLanguages.join(", ")}`);
  }
  if (matchedEvidence.length > 0) {
    reasons.push(`기술 근거: ${matchedEvidence.map((item) => `${item.stack}(${item.repositories[0]})`).join(", ")}`);
  } else {
    reasons.push("요구 기술과 직접 연결되는 저장소 근거가 부족합니다.");
  }
  if (otherRoleTechFound.length > 0) {
    reasons.push(`그 외 확인된 기술(${otherRoleTechFound.slice(0, 3).join(", ")})은 현재 포지션 평가에 직접 반영하지 않았습니다.`);
  }

  return reasons;
}

function createImprovements(matchedStacks: number, projectStacks: string[], recentRepos: number, readmeAnalyzedRepos: number) {
  const improvements: string[] = [];

  if (matchedStacks < projectStacks.length) {
    improvements.push(`요구 기술 중 ${projectStacks.length - matchedStacks}개는 GitHub 공개 저장소에서 명확한 근거가 부족합니다.`);
  }
  if (readmeAnalyzedRepos < 2) {
    improvements.push("README가 충분하지 않아 프로젝트 설명력과 문서화 습관은 추가 확인이 필요합니다.");
  }
  if (recentRepos === 0) {
    improvements.push("최근 90일 활동성이 낮아 현재 개발 지속성을 확인할 필요가 있습니다.");
  }

  improvements.push("팀 프로젝트 저장소의 전체 기술 스택은 후보자의 직접 기여 기술과 다를 수 있습니다.");
  improvements.push("공개 GitHub 데이터만으로 실제 담당 역할을 완전히 판단할 수 없습니다. 최종 선발 전 저장소 검토와 인터뷰가 필요합니다.");

  if (improvements.length <= 2) {
    improvements.unshift("점수는 양호하지만 실제 팀 협업 경험과 코드 품질은 인터뷰에서 확인하는 것이 좋습니다.");
  }

  return improvements;
}

function createScorePolicy() {
  return {
    skillMatch: "package.json, requirements.txt, build.gradle, pom.xml, README, Repository Language와 포지션 관련 커밋 언어를 바탕으로 요구 기술 사용 근거를 계산합니다.",
    projectFit: "프로젝트 설명과 지원자 README/저장소 설명/토픽의 기능·도메인 유사도를 비교합니다.",
    repositoryQuality: "README, 설정 파일, 테스트/린트/포맷, Docker, CI/CD, 계층형 폴더 구조를 종합해 저장소 완성도를 계산합니다.",
    activity: "최근 30/90/180일 GitHub contribution(커밋, PR, 리뷰, 이슈)을 가중 평균해 최근 개발 활동성을 계산합니다.",
    starBonus: "Star는 기본 점수에 크게 반영하지 않고, 10개 이상 star 저장소가 있을 때만 소폭 가산합니다."
  };
}

export async function analyzeCandidateWithGitHub(request: CandidateAnalyzeRequest): Promise<CandidateAnalysis> {
  const { profile, repositories } = await fetchGitHubCandidate(request.githubUrl);
  const contributionWindows = await fetchContributions(profile.login);
  const [fileAnalysis, treeAnalysis, positionFilter] = await Promise.all([
    fetchRepoFileAnalysis(profile.login, repositories).catch(() => null),
    fetchRepoTreeAnalysis(profile.login, repositories).catch(() => null),
    fetchContributorPositionAnalysis(profile.login, repositories, request.targetRole).catch(() => null)
  ]);
  const projectStacks = request.projectStacks.filter(Boolean);
  const { scores, stats, evidence, matchedStacks } = calculateScores(
    repositories,
    projectStacks,
    contributionWindows,
    request.targetRole,
    fileAnalysis,
    treeAnalysis,
    positionFilter,
    request.projectDescription
  );
  const devHookScore = clamp(
    scores.skillMatch * 0.35 +
      scores.projectFit * 0.3 +
      scores.repositoryQuality * 0.2 +
      scores.activity * 0.15 +
      scores.starBonus
  );
  const primaryLanguages = getPrimaryLanguages(repositories);
  const topRepositories = [...repositories]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 3)
    .map((repo) => ({
      name: repo.name,
      stars: repo.stargazers_count,
      language: repo.language
    }));
  const baseAnalysis: CandidateAnalysis = {
    username: profile.login,
    githubUrl: profile.html_url,
    role: request.targetRole ?? "지원자",
    targetRole: request.targetRole,
    devHookScore,
    scores,
    summary: createSummary(profile.login, matchedStacks, projectStacks, devHookScore, request.targetRole),
    reasons: createReasons(repositories, primaryLanguages, evidence, stats.readmeAnalyzedRepos, fileAnalysis, treeAnalysis, positionFilter),
    improvements: createImprovements(matchedStacks, projectStacks, stats.recentlyUpdatedRepos, stats.readmeAnalyzedRepos),
    evidence,
    scorePolicy: createScorePolicy(),
    projectContext: {
      description: request.projectDescription,
      requiredStacks: projectStacks,
      targetRole: request.targetRole
    },
    githubStats: {
      publicRepos: profile.public_repos,
      followers: profile.followers,
      totalStars: stats.totalStars,
      totalForks: stats.totalForks,
      primaryLanguages,
      recentlyUpdatedRepos: stats.recentlyUpdatedRepos,
      lastActiveAt: stats.lastActiveAt,
      readmeAnalyzedRepos: stats.readmeAnalyzedRepos,
      fileAnalyzedRepos: stats.fileAnalyzedRepos,
      treeAnalyzedRepos: stats.treeAnalyzedRepos,
      structureBonus: stats.structureBonus,
      structureSignals: stats.structureSignals,
      positionDetectedLanguages: stats.positionDetectedLanguages,
      positionRelevantRepos: stats.positionRelevantRepos,
      positionFilteredRepos: stats.positionFilteredRepos,
      positionLanguageFilter: positionFilter ?? undefined,
      detectedStacksFromFiles: fileAnalysis?.allDetectedStacks ?? [],
      contributions: contributionWindows,
      topRepositories
    }
  };
  const aiReview = await generateGeminiCandidateSummary(baseAnalysis);

  return {
    ...baseAnalysis,
    summary: aiReview.summary || baseAnalysis.summary,
    reasons: aiReview.reasons.length > 0 ? aiReview.reasons : baseAnalysis.reasons,
    improvements: aiReview.improvements.length > 0 ? aiReview.improvements : baseAnalysis.improvements,
    interviewQuestions: aiReview.interviewQuestions,
    summaryProvider: aiReview.provider,
    aiReview
  };
}
