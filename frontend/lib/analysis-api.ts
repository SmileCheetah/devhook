import type {
  CandidateAnalysis,
  CandidateAnalyzeRequest,
  CreateProjectRequest,
  ProjectAnalysis,
  ProjectAnalyzeRequest,
  ProjectForm,
  ProjectWorkspace,
  UpdateProjectAnalysisRequest,
} from "./analysis-types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message)
  }
}

async function requestJson<TResponse>(path: string, options: RequestInit = {}): Promise<TResponse> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { code?: string; message?: string } | null
    throw new ApiError(errorBody?.message ?? "API 요청에 실패했습니다.", errorBody?.code)
  }

  if (response.status === 204) {
    return undefined as TResponse
  }

  return response.json() as Promise<TResponse>
}

export function analyzeProject(requestBody: ProjectAnalyzeRequest): Promise<ProjectAnalysis> {
  return requestJson<ProjectAnalysis>("/api/projects/analyze", {
    method: "POST",
    body: JSON.stringify(requestBody),
  })
}

export function analyzeCandidate(requestBody: CandidateAnalyzeRequest): Promise<CandidateAnalysis> {
  return requestJson<CandidateAnalysis>("/api/candidates/analyze", {
    method: "POST",
    body: JSON.stringify(requestBody),
  })
}

export function listProjects(): Promise<ProjectWorkspace[]> {
  return requestJson<ProjectWorkspace[]>("/api/projects")
}

export function createProject(requestBody: CreateProjectRequest): Promise<ProjectWorkspace> {
  return requestJson<ProjectWorkspace>("/api/projects", {
    method: "POST",
    body: JSON.stringify(requestBody),
  })
}

export function updateProjectForm(projectId: string, form: ProjectForm): Promise<ProjectWorkspace> {
  return requestJson<ProjectWorkspace>(`/api/projects/${projectId}/form`, {
    method: "PATCH",
    body: JSON.stringify({ form }),
  })
}

export function analyzeProjectInWorkspace(projectId: string, requestBody: ProjectAnalyzeRequest): Promise<ProjectWorkspace> {
  return requestJson<ProjectWorkspace>(`/api/projects/${projectId}/analyze`, {
    method: "POST",
    body: JSON.stringify(requestBody),
  })
}

export function updateProjectAnalysis(
  projectId: string,
  requestBody: UpdateProjectAnalysisRequest,
): Promise<ProjectWorkspace> {
  return requestJson<ProjectWorkspace>(`/api/projects/${projectId}/analysis`, {
    method: "PATCH",
    body: JSON.stringify(requestBody),
  })
}

export function saveGithubUrls(projectId: string, githubUrls: string[]): Promise<ProjectWorkspace> {
  return requestJson<ProjectWorkspace>(`/api/projects/${projectId}/github-urls`, {
    method: "PATCH",
    body: JSON.stringify({ githubUrls }),
  })
}

export function analyzeCandidatesInWorkspace(
  projectId: string,
  githubUrls: string[],
  targetRole?: string,
  projectStacks?: string[],
  projectDescription?: string,
): Promise<ProjectWorkspace> {
  return requestJson<ProjectWorkspace>(`/api/projects/${projectId}/candidates/analyze`, {
    method: "POST",
    body: JSON.stringify({ githubUrls, targetRole, projectStacks, projectDescription }),
  })
}

export function deleteProject(projectId: string): Promise<void> {
  return requestJson<void>(`/api/projects/${projectId}`, {
    method: "DELETE",
  })
}
