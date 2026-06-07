import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

export function Hero() {
  return (
    <section className="hero-gradient relative overflow-hidden px-6 py-24 md:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-6">
              <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl">
                GitHub 링크만으로 보기 어려운
                <br />
                <span className="text-muted-foreground">지원자 역량을 한눈에 비교하세요</span>
              </h1>
              <p className="max-w-lg text-lg text-muted-foreground">
                DevHook은 프로젝트 요구 기술과 지원자의 GitHub 활동을 분석해 팀장의 팀원 선발을 돕는 AI 기반 분석 도구입니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Button size="lg" asChild>
                <Link href="/dashboard?new=1">분석하러가기</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#preview">데모 보기</Link>
              </Button>
            </div>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <svg
                  className="h-4 w-4 text-primary"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Mock API 기반 MVP</span>
              </div>
              <div className="flex items-center gap-2">
                <svg
                  className="h-4 w-4 text-primary"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>GitHub/AI 실제 연동 전 데모</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <Card className="overflow-hidden border-border bg-card p-6 shadow-2xl shadow-black/5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground">
                    김지훈
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">김지훈</p>
                    <p className="text-sm text-muted-foreground">
                      Frontend Developer
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-2xl font-bold text-primary">87</span>
                  <span className="text-xs text-muted-foreground">
                    DevHook Score
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Skill Match
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: "92%" }}
                      />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      92
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Activity
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: "85%" }}
                      />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      85
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Repo Power
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: "83%" }}
                      />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      83
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Consistency
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: "88%" }}
                      />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      88
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-muted/50 p-4">
                <p className="text-sm font-medium text-foreground">
                  AI 분석 요약
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  React 경험이 풍부하고 GitHub 활동이 꾸준합니다. 프론트엔드 개발 역할에 적합한 지원자입니다.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
