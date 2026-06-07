export interface ContributionData {
  commits: number;
  pullRequests: number;
  reviews: number;
  issues: number;
}

export interface ContributionWindows {
  recent: ContributionData;
  mid: ContributionData;
  longterm: ContributionData;
}

export interface RepoFileAnalysis {
  repoName: string;
  detectedStacks: string[];
  hasTest: boolean;
  hasLint: boolean;
  hasDocker: boolean;
  hasCiCd: boolean;
}

export interface CandidateFileAnalysis {
  repos: RepoFileAnalysis[];
  allDetectedStacks: string[];
}

export interface RepoTreeAnalysis {
  repoName: string;
  hasTest: boolean;
  hasLint: boolean;
  hasDocker: boolean;
  hasCiCd: boolean;
  hasLayeredArchitecture: boolean;
}

export interface CandidateTreeAnalysis {
  repos: RepoTreeAnalysis[];
  structureBonus: number;
  structureSignals: string[];
}

export interface CommitContribution {
  repoName: string;
  additions: number;
  deletions: number;
  commits: number;
}

export interface RepoLanguageFilter {
  repoName: string;
  dominantLanguages: string[];
  isRelevant: boolean;
  filteredReason?: string;
}

export interface PositionFilterResult {
  relevantRepos: RepoLanguageFilter[];
  filteredRepos: RepoLanguageFilter[];
  detectedByPosition: string[];
}
