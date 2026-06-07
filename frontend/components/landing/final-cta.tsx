import Link from "next/link"
import { Button } from "@/components/ui/button"

export function FinalCTA() {
  return (
    <section className="cta-gradient bg-card px-6 py-24">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
          GitHub를 보는 시간을 줄이고,
          <br />
          <span className="text-muted-foreground">프로젝트를 만드는 시간에 집중하세요</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
          오늘 지원자 분석을 시작하고 확신을 가지고 다음 채용을 결정하세요.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button size="lg" className="w-full sm:w-auto" asChild>
            <Link href="/dashboard?new=1">분석하러가기</Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-full sm:w-auto"
            asChild
          >
            <Link href="#preview">데모 보기</Link>
          </Button>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          무료로 시작하세요. 신용카드가 필요하지 않습니다.
        </p>
      </div>
    </section>
  )
}
