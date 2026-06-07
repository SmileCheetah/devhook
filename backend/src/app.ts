import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { candidateRouter } from "./routes/candidate.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { projectRouter } from "./routes/project.routes.js";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/projects", projectRouter);
app.use("/api/candidates", candidateRouter);

app.use((_req, res) => {
  res.status(404).json({ message: "요청한 API를 찾을 수 없습니다." });
});

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "서버 내부 오류가 발생했습니다." });
};

app.use(errorHandler);
