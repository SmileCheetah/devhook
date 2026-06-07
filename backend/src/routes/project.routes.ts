import { Router } from "express";
import {
  analyzeCandidatesInFolder,
  analyzeProject,
  analyzeProjectInFolder,
  createProjectFolder,
  getProjectFolder,
  getProjects,
  removeProjectFolder,
  updateProjectFolderAnalysis,
  updateProjectFolderForm,
  updateProjectGithubUrls
} from "../controllers/project.controller.js";

export const projectRouter = Router();

projectRouter.get("/", getProjects);
projectRouter.post("/", createProjectFolder);
projectRouter.post("/analyze", analyzeProject);
projectRouter.get("/:id", getProjectFolder);
projectRouter.patch("/:id/form", updateProjectFolderForm);
projectRouter.patch("/:id/analysis", updateProjectFolderAnalysis);
projectRouter.post("/:id/analyze", analyzeProjectInFolder);
projectRouter.patch("/:id/github-urls", updateProjectGithubUrls);
projectRouter.post("/:id/candidates/analyze", analyzeCandidatesInFolder);
projectRouter.delete("/:id", removeProjectFolder);
