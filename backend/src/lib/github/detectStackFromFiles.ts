const NPM_STACK_MAP: Record<string, string> = {
  react: "React",
  next: "Next.js",
  vue: "Vue",
  nuxt: "Nuxt",
  "@angular/core": "Angular",
  typescript: "TypeScript",
  express: "Express",
  "@nestjs/core": "NestJS",
  prisma: "Prisma",
  typeorm: "TypeORM",
  jest: "Jest",
  vitest: "Vitest",
  eslint: "ESLint",
  prettier: "Prettier",
  zustand: "Zustand",
  redux: "Redux"
};

const JVM_STACK_MAP: Record<string, string> = {
  "spring-boot": "Spring Boot",
  "spring-data-jpa": "JPA",
  querydsl: "QueryDSL",
  junit: "JUnit",
  mysql: "MySQL",
  postgresql: "PostgreSQL",
  redis: "Redis"
};

const PYTHON_STACK_MAP: Record<string, string> = {
  django: "Django",
  fastapi: "FastAPI",
  flask: "Flask",
  sqlalchemy: "SQLAlchemy",
  pytest: "Pytest"
};

function unique(values: string[]) {
  return [...new Set(values)];
}

function detectFromPackageJson(content: string) {
  try {
    const parsed = JSON.parse(content) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const dependencies = {
      ...(parsed.dependencies ?? {}),
      ...(parsed.devDependencies ?? {})
    };
    const dependencyNames = new Set(Object.keys(dependencies));

    return Object.entries(NPM_STACK_MAP)
      .filter(([dependencyName]) => dependencyNames.has(dependencyName))
      .map(([, stack]) => stack);
  } catch {
    return [];
  }
}

function detectByKeyword(content: string, stackMap: Record<string, string>) {
  const normalizedContent = content.toLowerCase();

  return Object.entries(stackMap)
    .filter(([keyword]) => normalizedContent.includes(keyword.toLowerCase()))
    .map(([, stack]) => stack);
}

function detectDockerCompose(content: string) {
  return detectByKeyword(content, {
    mysql: "MySQL",
    postgresql: "PostgreSQL",
    postgres: "PostgreSQL",
    redis: "Redis"
  });
}

export function detectStackFromFiles(fileName: string, content: string): string[] {
  if (!content.trim()) {
    return [];
  }

  if (fileName.endsWith("package.json")) {
    return unique(detectFromPackageJson(content));
  }

  if (fileName.endsWith("build.gradle") || fileName.endsWith("pom.xml")) {
    return unique(detectByKeyword(content, JVM_STACK_MAP));
  }

  if (fileName.endsWith("requirements.txt") || fileName.endsWith("pyproject.toml")) {
    return unique(detectByKeyword(content, PYTHON_STACK_MAP));
  }

  if (fileName.endsWith("docker-compose.yml")) {
    return unique(detectDockerCompose(content));
  }

  return [];
}
