"use client"

import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const candidateData = {
  name: "박서연",
  role: "Full Stack Developer",
  avatar: "박서연",
  score: 87,
  metrics: [
    { label: "Skill Match", value: 92 },
    { label: "Activity", value: 85 },
    { label: "Repo Power", value: 83 },
    { label: "Consistency", value: 88 },
  ],
  skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "AWS"],
  summary:
    "3년 이상의 꾸준한 기여와 함께 강력한 풀스택 경험을 보유하고 있습니다. 프로덕션 수준의 프로젝트에서 뛰어난 React와 Node.js 역량을 보여주며, 클린 코드 작성 습관을 가진 활발한 오픈소스 기여자입니다.",
  repositories: [
    {
      name: "e-commerce-platform",
      stars: 234,
      language: "TypeScript",
      description: "풀스택 이커머스 솔루션",
    },
    {
      name: "react-dashboard",
      stars: 156,
      language: "React",
      description: "어드민 대시보드 템플릿",
    },
    {
      name: "api-gateway",
      stars: 89,
      language: "Node.js",
      description: "마이크로서비스 API 게이트웨이",
    },
  ],
}

export function ProductPreview() {
  return (
    <section id="preview" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            강력한 지원자 인사이트
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            확신 있는 채용 결정을 위해 필요한 모든 것을 한 곳에서 확인하세요.
          </p>
        </div>

        <Card className="overflow-hidden border-border bg-card shadow-2xl shadow-black/5">
          <div className="border-b border-border bg-muted/30 px-6 py-4">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-400" />
              <div className="h-3 w-3 rounded-full bg-amber-400" />
              <div className="h-3 w-3 rounded-full bg-emerald-400" />
              <span className="ml-4 text-sm text-muted-foreground">
                DevHook 분석 대시보드
              </span>
            </div>
          </div>

          <div className="p-6 md:p-8">
            <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-xl font-bold text-primary">
                  {candidateData.avatar.slice(0, 2)}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">
                    {candidateData.name}
                  </h3>
                  <p className="text-muted-foreground">{candidateData.role}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {candidateData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center rounded-2xl bg-muted/50 px-8 py-4">
                <span className="text-4xl font-bold text-primary">
                  {candidateData.score}
                </span>
                <span className="text-sm text-muted-foreground">
                  DevHook Score
                </span>
              </div>
            </div>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="mb-6 h-auto w-full justify-start gap-2 bg-transparent p-0">
                <TabsTrigger
                  value="overview"
                  className="rounded-lg data-[state=active]:bg-muted data-[state=active]:shadow-none"
                >
                  개요
                </TabsTrigger>
                <TabsTrigger
                  value="repositories"
                  className="rounded-lg data-[state=active]:bg-muted data-[state=active]:shadow-none"
                >
                  레포지토리
                </TabsTrigger>
                <TabsTrigger
                  value="activity"
                  className="rounded-lg data-[state=active]:bg-muted data-[state=active]:shadow-none"
                >
                  활동
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-0">
                <div className="grid gap-6 md:grid-cols-2">
                  <Card className="border-border bg-muted/30 p-6">
                    <h4 className="mb-4 font-semibold text-foreground">
                      성과 지표
                    </h4>
                    <div className="space-y-4">
                      {candidateData.metrics.map((metric) => (
                        <div key={metric.label}>
                          <div className="mb-1 flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              {metric.label}
                            </span>
                            <span className="font-medium text-foreground">
                              {metric.value}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${metric.value}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="border-border bg-muted/30 p-6">
                    <h4 className="mb-4 font-semibold text-foreground">
                      AI 분석
                    </h4>
                    <p className="leading-relaxed text-muted-foreground">
                      {candidateData.summary}
                    </p>
                    <div className="mt-4 flex items-center gap-2 rounded-lg bg-ai/10 p-3">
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
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span className="text-sm font-medium text-ai">
                        프로젝트에 추천
                      </span>
                    </div>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="repositories" className="mt-0">
                <div className="grid gap-4 md:grid-cols-3">
                  {candidateData.repositories.map((repo) => (
                    <Card
                      key={repo.name}
                      className="border-border bg-muted/30 p-5"
                    >
                      <div className="mb-2 flex items-start justify-between">
                        <h5 className="font-semibold text-foreground">
                          {repo.name}
                        </h5>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <svg
                            className="h-4 w-4"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          <span className="text-sm">{repo.stars}</span>
                        </div>
                      </div>
                      <p className="mb-3 text-sm text-muted-foreground">
                        {repo.description}
                      </p>
                      <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                        {repo.language}
                      </span>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="activity" className="mt-0">
                <Card className="border-border bg-muted/30 p-6">
                  <h4 className="mb-4 font-semibold text-foreground">
                    기여 활동
                  </h4>
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: 35 }).map((_, i) => {
                      const intensity = Math.random()
                      return (
                        <div
                          key={i}
                          className={`aspect-square rounded-sm ${
                            intensity > 0.8
                              ? "bg-primary"
                              : intensity > 0.5
                                ? "bg-primary/60"
                                : intensity > 0.2
                                  ? "bg-primary/30"
                                  : "bg-muted"
                          }`}
                        />
                      )
                    })}
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground">
                    지난 1년간 432개의 기여
                  </p>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </Card>
      </div>
    </section>
  )
}
