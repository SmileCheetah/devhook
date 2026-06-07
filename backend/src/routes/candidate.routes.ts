import { Router } from "express";
import { analyzeCandidate } from "../controllers/candidate.controller.js";

export const candidateRouter = Router();

candidateRouter.post("/analyze", analyzeCandidate);
