import { analyzeCandidateWithGitHub } from "./githubCandidateAnalysis.service.js";
import { analyzeProjectMock } from "./mockProjectAnalysis.service.js";
import { prisma } from "./prisma.service.js";
import type {
  CandidateAnalysis,
  ProjectAnalysis,
  ProjectAnalyzeRequest,
  ProjectForm,
  ProjectWorkspace
} from "../types/analysis.types.js";

const defaultProjectForm: ProjectForm = {
  description: "",
  techStacks: "",
  role: "Frontend",
  duration: "8 weeks"
};

function splitStacks(techStacks: string) {
  return techStacks
    .split(",")
    .map((stack) => stack.trim())
    .filter(Boolean);
}

function getStacksForRole(projectAnalysis: ProjectAnalysis | null, fallbackStacks: string[], targetRole?: string) {
  const roleSkillSets = projectAnalysis?.roleSkillSets ?? [];

  if (targetRole) {
    const matchedRoleSkillSet = roleSkillSets.find((item) => item.role === targetRole);

    if (matchedRoleSkillSet && matchedRoleSkillSet.techStack.length > 0) {
      return matchedRoleSkillSet.techStack;
    }
  }

  const allRoleStacks = roleSkillSets.flatMap((item) => item.techStack);

  if (allRoleStacks.length > 0) {
    return [...new Set(allRoleStacks)];
  }

  return projectAnalysis?.requiredStacks ?? fallbackStacks;
}

function isValidGithubUrl(url: string) {
  return url.trim().startsWith("https://github.com/");
}

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function stringifyJson(value: unknown) {
  return JSON.stringify(value);
}

function normalizeGithubUrl(url: string) {
  return url.trim().replace(/\/$/, "").toLowerCase();
}

function mergeUniqueGithubUrls(currentUrls: string[], nextUrls: string[]) {
  const urlMap = new Map<string, string>();

  for (const url of [...currentUrls, ...nextUrls]) {
    if (isValidGithubUrl(url)) {
      urlMap.set(normalizeGithubUrl(url), url.trim());
    }
  }

  return [...urlMap.values()];
}

function toWorkspace(project: {
  id: string;
  name: string;
  description: string;
  formJson: string;
  githubUrlsJson: string;
  projectAnalysisJson: string | null;
  candidatesJson: string;
  createdAt: Date;
  updatedAt: Date;
}): ProjectWorkspace {
  return {
    id: project.id,
    name: project.name,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    form: parseJson<ProjectForm>(project.formJson, {
      ...defaultProjectForm,
      description: project.description
    }),
    githubUrls: parseJson<string[]>(project.githubUrlsJson, []),
    projectAnalysis: parseJson<ProjectAnalysis | null>(project.projectAnalysisJson, null),
    candidates: parseJson<CandidateAnalysis[]>(project.candidatesJson, [])
  };
}

export async function listProjects() {
  const projects = await prisma.project.findMany({
    orderBy: {
      updatedAt: "desc"
    }
  });

  return projects.map(toWorkspace);
}

export async function createProject(name: string, description: string) {
  const form: ProjectForm = {
    ...defaultProjectForm,
    description
  };

  const project = await prisma.project.create({
    data: {
      name,
      description,
      formJson: stringifyJson(form),
      githubUrlsJson: stringifyJson([]),
      candidatesJson: stringifyJson([])
    }
  });

  return toWorkspace(project);
}

export async function getProject(id: string) {
  const project = await prisma.project.findUnique({
    where: {
      id
    }
  });

  return project ? toWorkspace(project) : null;
}

export async function deleteProject(id: string) {
  try {
    await prisma.project.delete({
      where: {
        id
      }
    });

    return true;
  } catch {
    return false;
  }
}

export async function updateProjectForm(id: string, form: ProjectForm) {
  const project = await prisma.project
    .update({
      where: {
        id
      },
      data: {
        description: form.description,
        formJson: stringifyJson(form)
      }
    })
    .catch(() => null);

  return project ? toWorkspace(project) : null;
}

export async function updateProjectAnalysis(id: string, projectAnalysis: ProjectAnalysis) {
  const project = await prisma.project
    .update({
      where: {
        id
      },
      data: {
        projectAnalysisJson: stringifyJson(projectAnalysis)
      }
    })
    .catch(() => null);

  return project ? toWorkspace(project) : null;
}

export async function analyzeAndSaveProject(id: string, request: ProjectAnalyzeRequest) {
  const currentProject = await getProject(id);

  if (!currentProject) {
    return null;
  }

  const projectAnalysis = analyzeProjectMock(request);
  const form: ProjectForm = {
    description: request.description,
    techStacks: request.techStacks.join(", "),
    role: request.role,
    duration: request.duration
  };

  const project = await prisma.project.update({
    where: {
      id
    },
    data: {
      description: request.description,
      formJson: stringifyJson(form),
      projectAnalysisJson: stringifyJson(projectAnalysis),
      candidatesJson: stringifyJson([])
    }
  });

  return toWorkspace(project);
}

export async function updateGithubUrls(id: string, githubUrls: string[]) {
  const project = await prisma.project
    .update({
      where: {
        id
      },
      data: {
        githubUrlsJson: stringifyJson(githubUrls)
      }
    })
    .catch(() => null);

  return project ? toWorkspace(project) : null;
}

export async function analyzeAndSaveCandidates(
  id: string,
  githubUrls: string[],
  targetRole?: string,
  projectStacksOverride?: string[],
  projectDescriptionOverride?: string
) {
  const project = await getProject(id);

  if (!project) {
    return null;
  }

  const validGithubUrls = githubUrls.filter(isValidGithubUrl);
  const projectStacks =
    projectStacksOverride && projectStacksOverride.length > 0
      ? projectStacksOverride
      : getStacksForRole(project.projectAnalysis, splitStacks(project.form.techStacks), targetRole);
  const candidates: CandidateAnalysis[] = await Promise.all(
    validGithubUrls.map((githubUrl) =>
      analyzeCandidateWithGitHub({
        githubUrl,
        projectStacks,
        targetRole,
        projectDescription: projectDescriptionOverride?.trim() || project.form.description || project.name
      })
    )
  );
  const analyzedCandidateUrls = new Set(candidates.map((candidate) => normalizeGithubUrl(candidate.githubUrl)));
  const mergedCandidates = [
    ...project.candidates.filter((candidate) => !analyzedCandidateUrls.has(normalizeGithubUrl(candidate.githubUrl))),
    ...candidates
  ];
  const mergedGithubUrls = mergeUniqueGithubUrls(project.githubUrls, githubUrls);

  const updatedProject = await prisma.project.update({
    where: {
      id
    },
    data: {
      githubUrlsJson: stringifyJson(mergedGithubUrls),
      candidatesJson: stringifyJson(mergedCandidates)
    }
  });

  return toWorkspace(updatedProject);
}
