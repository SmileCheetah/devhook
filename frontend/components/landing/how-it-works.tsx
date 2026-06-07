import { Card } from "@/components/ui/card"

const steps = [
  {
    number: "01",
    title: "프로젝트 설명",
    description: "프로젝트 요구사항과 필요한 기술을 정의하세요.",
  },
  {
    number: "02",
    title: "프로젝트 요구사항 분석",
    description: "필요 기술, 난이도, 추천 팀 구성을 확인합니다.",
  },
  {
    number: "03",
    title: "지원자 GitHub 입력",
    description: "여러 지원자의 GitHub URL을 한 번에 입력합니다.",
  },
  {
    number: "04",
    title: "DevHook Score 비교",
    description: "Skill Match, Activity, Repo Power, Consistency를 비교합니다.",
  },
  {
    number: "05",
    title: "최종 추천",
    description: "가장 적합한 후보와 추천 근거를 확인합니다.",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-card px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            DevHook 작동 방식
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            프로젝트 설명부터 데이터 기반 채용 결정까지 몇 분이면 충분합니다.
          </p>
        </div>

        <div className="relative">
          <div className="absolute left-0 right-0 top-8 hidden h-0.5 bg-border md:block" />

          <div className="grid gap-8 md:grid-cols-5">
            {steps.map((step, index) => (
              <div key={index} className="relative flex flex-col items-center text-center">
                <div className="relative z-10 mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-background text-xl font-bold text-primary shadow-lg shadow-black/5 ring-1 ring-border">
                  {step.number}
                </div>
                <h3 className="mb-2 text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {step.description}
                </p>
                {index < steps.length - 1 && (
                  <div className="absolute -right-4 top-8 hidden text-border md:block">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Example Card for Step 1 */}
        <div className="mt-16">
          <div className="mx-auto max-w-4xl">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="border-border bg-background p-6">
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                    입력
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">프로젝트 설명 예시</span>
                </div>
                <p className="text-foreground leading-relaxed">
                  "React와 Spring 기반 관광 플랫폼을 만들고 싶습니다."
                </p>
              </Card>

              <Card className="border-primary/20 bg-primary/5 p-6">
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
                    AI
                  </div>
                  <span className="text-sm font-medium text-primary">분석 결과</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">필요 인원</span>
                    <span className="text-sm font-medium text-foreground">Frontend 1명 / Backend 1명</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">필수 기술</span>
                    <span className="text-sm font-medium text-foreground">React, Spring Boot</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">예상 기간</span>
                    <span className="text-sm font-medium text-foreground">8~12주</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
