"use client"

import { Card } from "@/components/ui/card"
import { getScoreBarColor } from "@/lib/score"

const candidates = [
  {
    name: "박서연",
    avatar: "박서",
    role: "Full Stack Developer",
    score: 87,
    skillMatch: 92,
    activity: 85,
    repoPower: 83,
    consistency: 88,
    highlight: "React & Node.js 전문가",
    recommended: true,
  },
  {
    name: "이민수",
    avatar: "이민",
    role: "Backend Developer",
    score: 82,
    skillMatch: 78,
    activity: 89,
    repoPower: 85,
    consistency: 76,
    highlight: "Go & Python 전문가",
    recommended: false,
  },
  {
    name: "김하은",
    avatar: "김하",
    role: "Frontend Developer",
    score: 74,
    skillMatch: 71,
    activity: 72,
    repoPower: 78,
    consistency: 75,
    highlight: "Vue.js 스페셜리스트",
    recommended: false,
  },
]

export function Comparison() {
  return (
    <section id="features" className="bg-card px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            객관적으로 지원자 비교하기
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            표준화된 지표로 나란히 비교하여 올바른 선택을 도와드립니다.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {candidates.map((candidate, index) => (
            <Card
              key={index}
              className={`relative overflow-hidden border-border bg-background p-6 transition-all hover:shadow-lg ${
                candidate.recommended
                  ? "ring-2 ring-primary"
                  : ""
              }`}
            >
              {candidate.recommended && (
                <div className="absolute right-4 top-4">
                  <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    최적 매칭
                  </span>
                </div>
              )}

              <div className="mb-6 flex items-center gap-4">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold ${
                    candidate.recommended
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {candidate.avatar}
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">
                    {candidate.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {candidate.role}
                  </p>
                </div>
              </div>

              <div className="mb-6 flex items-center justify-center rounded-2xl bg-muted/50 py-4">
                <div className="text-center">
                  <span
                    className={`text-4xl font-bold ${
                      candidate.recommended
                        ? "text-primary"
                        : "text-foreground"
                    }`}
                  >
                    {candidate.score}
                  </span>
                  <p className="text-sm text-muted-foreground">DevHook Score</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Skill Match
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {candidate.skillMatch}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${candidate.skillMatch}%`, backgroundColor: getScoreBarColor(candidate.skillMatch) }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Activity
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {candidate.activity}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${candidate.activity}%`, backgroundColor: getScoreBarColor(candidate.activity) }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Repo Power
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {candidate.repoPower}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${candidate.repoPower}%`, backgroundColor: getScoreBarColor(candidate.repoPower) }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Consistency
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {candidate.consistency}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${candidate.consistency}%`, backgroundColor: getScoreBarColor(candidate.consistency) }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-muted/50 p-3">
                <p className="text-center text-sm text-muted-foreground">
                  {candidate.highlight}
                </p>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-ai/20 bg-ai/5 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ai/10">
              <svg
                className="h-5 w-5 text-ai"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
            </div>
            <div>
              <p className="font-medium text-foreground">AI 추천</p>
              <p className="text-sm text-muted-foreground">
                프로젝트 요구사항을 기반으로 박서연 지원자가 뛰어난 풀스택 역량과 꾸준한 기여 이력으로 가장 적합한 매칭입니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
