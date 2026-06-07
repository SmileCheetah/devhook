import type { Request, Response } from "express";
import { GitHubApiError } from "../services/githubClient.service.js";
import { analyzeProjectMock } from "../services/mockProjectAnalysis.service.js";
import {
  analyzeAndSaveCandidates,
  analyzeAndSaveProject,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProjectAnalysis,
  updateGithubUrls,
  updateProjectForm
} from "../services/projectWorkspace.service.js";
import type {
  CreateProjectRequest,
  ProjectAnalyzeRequest,
  UpdateProjectAnalysisRequest,
  UpdateGithubUrlsRequest,
  UpdateProjectFormRequest
} from "../types/analysis.types.js";

export function analyzeProject(req: Request<unknown, unknown, ProjectAnalyzeRequest>, res: Response) {
  const analysis = analyzeProjectMock(req.body);
  res.json(analysis);
}

export async function getProjects(_req: Request, res: Response) {
  const projects = await listProjects();
  res.json(projects);
}

export async function createProjectFolder(req: Request<unknown, unknown, CreateProjectRequest>, res: Response) {
  const name = req.body.name?.trim();
  const description = req.body.description?.trim();

  if (!name || !description) {
    res.status(400).json({ message: "프로젝트 이름과 설명은 필수입니다." });
    return;
  }

  const project = await createProject(name, description);
  res.status(201).json(project);
}

export async function getProjectFolder(req: Request<{ id: string }>, res: Response) {
  const project = await getProject(req.params.id);

  if (!project) {
    res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
    return;
  }

  res.json(project);
}

export async function updateProjectFolderForm(
  req: Request<{ id: string }, unknown, UpdateProjectFormRequest>,
  res: Response
) {
  const project = await updateProjectForm(req.params.id, req.body.form);

  if (!project) {
    res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
    return;
  }

  res.json(project);
}

export async function analyzeProjectInFolder(
  req: Request<{ id: string }, unknown, ProjectAnalyzeRequest>,
  res: Response
) {
  const project = await analyzeAndSaveProject(req.params.id, req.body);

  if (!project) {
    res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
    return;
  }

  res.json(project);
}

export async function updateProjectFolderAnalysis(
  req: Request<{ id: string }, unknown, UpdateProjectAnalysisRequest>,
  res: Response
) {
  const project = await updateProjectAnalysis(req.params.id, req.body.projectAnalysis);

  if (!project) {
    res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
    return;
  }

  res.json(project);
}

export async function updateProjectGithubUrls(
  req: Request<{ id: string }, unknown, UpdateGithubUrlsRequest>,
  res: Response
) {
  const project = await updateGithubUrls(req.params.id, req.body.githubUrls ?? []);

  if (!project) {
    res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
    return;
  }

  res.json(project);
}

export async function analyzeCandidatesInFolder(
  req: Request<{ id: string }, unknown, UpdateGithubUrlsRequest>,
  res: Response
) {
  const githubUrls = req.body.githubUrls ?? [];

  if (githubUrls.length === 0) {
    res.status(400).json({ message: "분석할 GitHub URL이 없습니다." });
    return;
  }

  try {
    const project = await analyzeAndSaveCandidates(
      req.params.id,
      githubUrls,
      req.body.targetRole,
      req.body.projectStacks,
      req.body.projectDescription
    );

    if (!project) {
      res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
      return;
    }

    res.json(project);
  } catch (error) {
    if (error instanceof GitHubApiError) {
      res.status(error.status).json({ code: error.code, message: error.message });
      return;
    }

    res.status(500).json({ message: "지원자 분석 중 오류가 발생했습니다." });
  }
}

export async function removeProjectFolder(req: Request<{ id: string }>, res: Response) {
  const deleted = await deleteProject(req.params.id);

  if (!deleted) {
    res.status(404).json({ message: "프로젝트를 찾을 수 없습니다." });
    return;
  }

  res.status(204).send();
}
