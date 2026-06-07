export const POSITION_LANGUAGE_MAP = {
  Frontend: {
    languages: ["TypeScript", "JavaScript", "CSS", "HTML", "SCSS", "Vue"],
    extensions: [".tsx", ".jsx", ".ts", ".js", ".vue", ".css", ".scss"],
    stackKeywords: ["react", "vue", "angular", "next", "nuxt", "svelte"]
  },
  Backend: {
    languages: ["Java", "Kotlin", "Python", "Go", "Rust", "C#", "PHP"],
    extensions: [".java", ".kt", ".py", ".go", ".rs", ".cs", ".php"],
    stackKeywords: ["spring", "django", "fastapi", "express", "nestjs", "gin", "fiber", "laravel"]
  }
} as const;

export const AMBIGUOUS_LANGUAGES = ["JavaScript", "TypeScript"] as const;

export type Position = keyof typeof POSITION_LANGUAGE_MAP;
