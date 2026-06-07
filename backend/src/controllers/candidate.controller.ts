import type { Request, Response } from "express";
import { GitHubApiError } from "../services/githubClient.service.js";
import { analyzeCandidateWithGitHub } from "../services/githubCandidateAnalysis.service.js";
import type { CandidateAnalyzeRequest } from "../types/analysis.types.js";

export async function analyzeCandidate(req: Request<unknown, unknown, CandidateAnalyzeRequest>, res: Response) {
  try {
    const analysis = await analyzeCandidateWithGitHub(req.body);
    res.json(analysis);
  } catch (error) {
    if (error instanceof GitHubApiError) {
      res.status(error.status).json({ code: error.code, message: error.message });
      return;
    }

    res.status(500).json({ message: "지원자 분석 중 오류가 발생했습니다." });
  }
}
