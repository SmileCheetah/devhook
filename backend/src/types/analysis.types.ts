import type { ContributionWindows, PositionFilterResult } from "./github.js";

export type ProjectRole = "Frontend" | "Backend" | "Fullstack" | "Designer" | "PM";

export interface ProjectAnalyzeRequest {
  description: string;
  techStacks: string[];
  role: ProjectRole;
  duration: string;
  roleSkillSets?: RoleSkillSet[];
}

export interface ProjectForm {
  description: string;
  techStacks: string;
  role: ProjectRole;
  duration: string;
}

export interface ProjectAnalysis {
  projectType: string;
  difficulty: string;
  recommendedTeam: string[];
  requiredStacks: string[];
  requiredExperience: string[];
  roleSkillSets: RoleSkillSet[];
}

export interface RoleSkillSet {
  role: string;
  techStack: string[];
}

export interface CandidateAnalyzeRequest {
  githubUrl: string;
  projectStacks: string[];
  targetRole?: string;
  projectDescription?: string;
}

export interface CandidateScores {
  skillMatch: number;
  projectFit: number;
  repositoryQuality: number;
  activity: number;
  starBonus: number;
  repoPower?: number;
  consistency?: number;
}

export interface CandidateSummaryReview {
  summary: string;
  reasons: string[];
  improvements: string[];
  interviewQuestions: string[];
  provider: "gemini" | "rule-based";
  model?: string;
  generatedAt?: string;
}

export interface CandidateAnalysis {
  username: string;
  githubUrl: string;
  role: string;
  targetRole?: string;
  devHookScore: number;
  scores: CandidateScores;
  summary: string;
  reasons: string[];
  improvements?: string[];
  interviewQuestions?: string[];
  summaryProvider?: "gemini" | "rule-based";
  aiReview?: CandidateSummaryReview;
  evidence?: {
    stack: string;
    repositories: string[];
  }[];
  projectContext?: {
    description?: string;
    requiredStacks: string[];
    targetRole?: string;
  };
  scorePolicy?: {
    skillMatch: string;
    projectFit?: string;
    repositoryQuality?: string;
    activity: string;
    starBonus?: string;
    repoPower?: string;
    consistency?: string;
  };
  githubStats?: {
    publicRepos: number;
    followers: number;
    totalStars: number;
    totalForks: number;
    primaryLanguages: string[];
    recentlyUpdatedRepos: number;
    lastActiveAt: string | null;
    readmeAnalyzedRepos: number;
    fileAnalyzedRepos?: number;
    treeAnalyzedRepos?: number;
    structureBonus?: number;
    structureSignals?: string[];
    positionDetectedLanguages?: string[];
    positionRelevantRepos?: number;
    positionFilteredRepos?: number;
    positionLanguageFilter?: PositionFilterResult;
    detectedStacksFromFiles?: string[];
    contributions: ContributionWindows;
    topRepositories: {
      name: string;
      stars: number;
      language: string | null;
    }[];
  };
}

export interface ProjectWorkspace {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  form: ProjectForm;
  githubUrls: string[];
  projectAnalysis: ProjectAnalysis | null;
  candidates: CandidateAnalysis[];
}

export interface CreateProjectRequest {
  name: string;
  description: string;
}

export interface UpdateProjectFormRequest {
  form: ProjectForm;
}

export interface UpdateGithubUrlsRequest {
  githubUrls: string[];
  targetRole?: string;
  projectStacks?: string[];
  projectDescription?: string;
}

export interface UpdateProjectAnalysisRequest {
  projectAnalysis: ProjectAnalysis;
}
