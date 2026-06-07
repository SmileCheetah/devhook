import type { CandidateAnalysis, CandidateSummaryReview } from "../types/analysis.types.js";

const GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

interface GeminiGenerateContentResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
  }[];
}

interface RawGeminiReview {
  summary?: unknown;
  reasons?: unknown;
  improvements?: unknown;
}

function toStringArray(value: unknown, maxLength: number) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, maxLength);
}

function createFallbackReview(candidate: CandidateAnalysis): CandidateSummaryReview {
  return {
    summary: candidate.summary,
    reasons: candidate.reasons,
    improvements: candidate.improvements ?? [],
    interviewQuestions: candidate.interviewQuestions ?? [
      `${candidate.targetRole ?? "지원"} 역할에서 가장 자신 있는 프로젝트와 본인 기여도를 설명해 주세요.`,
      `DevHook Score 중 가장 낮은 항목을 보완하기 위해 어떤 노력을 했는지 설명해 주세요.`
    ],
    provider: "rule-based",
    model: "rule-based",
    generatedAt: new Date().toISOString()
  };
}

function extractJsonText(text: string) {
  const trimmed = text.trim();
  const fencedJson = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);

  if (fencedJson?.[1]) {
    return fencedJson[1].trim();
  }

  const startIndex = trimmed.indexOf("{");
  const endIndex = trimmed.lastIndexOf("}");

  if (startIndex >= 0 && endIndex > startIndex) {
    return trimmed.slice(startIndex, endIndex + 1);
  }

  return trimmed;
}

function parseGeminiReview(text: string): Omit<CandidateSummaryReview, "provider" | "model" | "generatedAt" | "interviewQuestions"> {
  const parsed = JSON.parse(extractJsonText(text)) as RawGeminiReview;

  return {
    summary: typeof parsed.summary === "string" ? parsed.summary : "",
    reasons: toStringArray(parsed.reasons, 3),
    improvements: toStringArray(parsed.improvements, 3)
  };
}

function createPrompt(candidate: CandidateAnalysis) {
  const analysisInput = {
    username: candidate.username,
    githubUrl: candidate.githubUrl,
    targetRole: candidate.targetRole,
    devHookScore: candidate.devHookScore,
    scores: candidate.scores,
    evidence: candidate.evidence,
    githubStats: candidate.githubStats,
    ruleBasedSummary: candidate.summary,
    ruleBasedReasons: candidate.reasons,
    ruleBasedImprovements: candidate.improvements,
    scorePolicy: candidate.scorePolicy
  };

  return `
너는 개발자 채용 평가를 돕는 기술 리크루팅 분석가다.
아래 DevHook의 정량 분석 결과를 바탕으로 지원자의 프로젝트 적합도를 한국어로 설명하라.

중요 규칙:
- 점수는 새로 계산하지 말고 제공된 DevHook 점수만 해석하라.
- 과장하지 말고 공개 GitHub 데이터에서 확인된 근거만 사용하라.
- 확실하지 않은 내용은 단정하지 말고 "추가 확인 필요"로 표현하라.
- 최종 선발 판단은 사용자가 하도록 표현하라.
- 반드시 JSON만 반환하라.

JSON 형식:
{
  "summary": "2~3문장 요약",
  "reasons": ["추천 또는 검토 이유 1", "추천 또는 검토 이유 2", "추천 또는 검토 이유 3"],
  "improvements": ["보완점 1", "보완점 2"]
}

분석 데이터:
${JSON.stringify(analysisInput, null, 2)}
`;
}

async function callGemini(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY가 설정되지 않았습니다.");
  }

  const response = await fetch(`${GEMINI_API_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API 요청 실패: ${response.status}`);
  }

  const data = (await response.json()) as GeminiGenerateContentResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";

  if (!text.trim()) {
    throw new Error("Gemini API 응답에 텍스트가 없습니다.");
  }

  return text;
}

export async function generateGeminiCandidateSummary(candidate: CandidateAnalysis): Promise<CandidateSummaryReview> {
  try {
    const text = await callGemini(createPrompt(candidate));
    const review = parseGeminiReview(text);

    if (!review.summary || review.reasons.length === 0 || review.improvements.length === 0) {
      throw new Error("Gemini API 응답 형식이 올바르지 않습니다.");
    }

    return {
      ...review,
      interviewQuestions: candidate.interviewQuestions ?? [],
      provider: "gemini",
      model: GEMINI_MODEL,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("[Gemini] 후보 요약 생성 실패, Rule-Based Summary 사용:", error);
    }

    return createFallbackReview(candidate);
  }
}
