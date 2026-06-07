import { Header } from "@/components/landing/header"
import { Hero } from "@/components/landing/hero"
import { Problem } from "@/components/landing/problem"
import { HowItWorks } from "@/components/landing/how-it-works"
import { ProductPreview } from "@/components/landing/product-preview"
import { Comparison } from "@/components/landing/comparison"
import { Target } from "@/components/landing/target"
import { Vision } from "@/components/landing/vision"
import { WhyDevHook } from "@/components/landing/why-devhook"
import { FinalCTA } from "@/components/landing/final-cta"
import { Footer } from "@/components/landing/footer"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Hero />
        <Problem />
        <HowItWorks />
        <ProductPreview />
        <Comparison />
        <Target />
        <Vision />
        <WhyDevHook />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}
