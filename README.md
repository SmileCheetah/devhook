# DevHook

GitHub 링크를 기반으로 지원자의 기술 역량과 프로젝트 적합도를 분석하여 팀장의 팀원 선발을 돕는 AI 기반 지원자 분석 서비스입니다.

이번 버전은 GitHub 공개 프로필/저장소 API, Gemini API 기반 프로젝트 맞춤형 자연어 분석, Prisma 기반 로컬 DB 저장을 1차 연동한 **GitHub API + Gemini Analysis Layer + Prisma DB 기반 MVP 구조**입니다.

## 기술 스택

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js, Express, TypeScript
- GitHub API: 공개 프로필, 공개 저장소 기반 지원자 분석
- AI Summary: Google Gemini API, 실패 시 Rule-Based Summary fallback
- Database: Prisma, SQLite 로컬 DB
- Mock: 프로젝트 분석 서비스

## 폴더 구조

```txt
devhook/
├── frontend/
│   └── Next.js + React + TypeScript + Tailwind CSS
└── backend/
    └── Node.js + Express + TypeScript
```

## 백엔드 실행 방법

```bash
cd backend
npm install
npm run db:migrate
npm run dev
```

GitHub GraphQL 기반 contribution 분석을 사용하므로 `backend/.env` 또는 터미널 환경변수에 `GITHUB_TOKEN`을 추가해야 합니다.

```env
DATABASE_URL="file:./dev.db"
GITHUB_TOKEN=github_personal_access_token
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL="gemini-2.5-flash"
```

토큰이 없으면 지원자 Activity 분석 API가 명시적으로 실패합니다. GitHub 개인 액세스 토큰은 공개 저장소 읽기 기준이면 충분합니다.

Gemini API Key가 있으면 지원자 분석 결과의 `summary`, `reasons`, `improvements`를 Gemini가 생성합니다.
`GEMINI_API_KEY`가 없거나 Gemini 요청이 실패하면 기존 Rule-Based Summary를 사용하므로 분석 자체는 계속 완료됩니다.

기본 주소:

```txt
http://localhost:4000
```

제공 API:

```txt
GET    /api/health

GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PATCH  /api/projects/:id/form
POST   /api/projects/:id/analyze
PATCH  /api/projects/:id/github-urls
POST   /api/projects/:id/candidates/analyze
DELETE /api/projects/:id

POST   /api/projects/analyze
POST   /api/candidates/analyze
```

### 주요 API 설명

#### `GET /api/health`

서버 상태를 확인합니다.

```json
{
  "status": "ok",
  "message": "DevHook API is running"
}
```

#### `POST /api/projects`

프로젝트 폴더를 생성합니다.

```json
{
  "name": "관광 플랫폼",
  "description": "React와 Spring 기반 관광 플랫폼을 만들고 싶습니다."
}
```

#### `POST /api/projects/:id/analyze`

특정 프로젝트 폴더의 프로젝트 분석 결과를 저장합니다.

```json
{
  "description": "React와 Spring 기반 관광 플랫폼을 만들고 싶습니다.",
  "techStacks": ["React", "Spring Boot"],
  "role": "Frontend",
  "duration": "8 weeks"
}
```

#### `PATCH /api/projects/:id/github-urls`

특정 프로젝트 폴더에 지원자 GitHub URL 목록을 저장합니다.

```json
{
  "githubUrls": ["https://github.com/example"],
  "targetRole": "Frontend",
  "projectStacks": ["React", "Next.js"],
  "projectDescription": "React와 Node.js 기반 사이드 프로젝트를 개발하고 있습니다."
}
```

#### `POST /api/projects/:id/candidates/analyze`

특정 프로젝트 폴더의 지원자 분석 결과를 저장합니다.

```json
{
  "githubUrls": ["https://github.com/example"]
}
```

`POST /api/projects/analyze`, `POST /api/candidates/analyze`는 기존 mock 분석용 단독 API입니다.

## 프론트엔드 실행 방법

```bash
cd frontend
npm install
npm run dev
```

기본 주소:

```txt
http://localhost:3000
```

프론트엔드가 호출하는 API 주소는 기본적으로 `http://localhost:4000`입니다.
필요하면 `frontend/.env`에 아래 값을 추가해 변경할 수 있습니다.

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
```

## 현재 구현된 기능

- v0 디자인 기반 랜딩 페이지
- Next.js 기반 토스 스타일 메인 대시보드
- 프로젝트 정보 입력 UI
- 프로젝트 분석 Mock API 호출
- 프로젝트 분석 결과 카드
- 다중 지원자 GitHub URL 입력 UI
- 실제 GitHub REST/GraphQL API 기반 지원자 분석
- Gemini API 기반 지원자 자연어 요약 생성
- Gemini API 실패/키 없음 상황의 Rule-Based Summary fallback
- DevHook Score 표시
- Skill Match, Project Fit, Repository Quality, Activity 점수 표시
- Star Bonus 소폭 가산
- package.json, requirements.txt, build.gradle, pom.xml 기반 실제 기술 사용 근거 분석
- README/저장소 설명/토픽과 프로젝트 설명을 비교하는 Project Fit 분석
- GitHub Trees API 기반 테스트, 린트, Docker, CI/CD, 계층형 폴더 구조 분석
- 최근 30/90/180일 GitHub contribution 기반 Activity 점수 계산
- 지원자 비교 카드
- 최종 추천 카드
- 프로젝트/지원자 분석 Skeleton UI
- mock service 분리 구조
- 프로젝트 폴더 생성/조회/삭제 API
- 프로젝트별 분석 결과 저장
- 프로젝트별 GitHub URL 저장
- 프로젝트별 지원자 분석 결과 저장
- Prisma + SQLite 기반 프로젝트/분석 결과 영속 저장
- 프론트 대시보드의 프로젝트 폴더 데이터를 백엔드 API와 연동

## 이후 구현 예정 기능

- MySQL 전환
- GitHub OAuth
- 로그인/회원가입
- 분석 이력 저장
- 지원자 상세 비교 리포트

## 실제 API 연결 시 수정할 파일

### GitHub API 연결

```txt
backend/src/services/githubClient.service.ts
backend/src/services/githubCandidateAnalysis.service.ts
backend/src/lib/github/fetchContributions.ts
backend/src/lib/scoring/activityScore.ts
```

현재는 GitHub 공개 프로필, 공개 저장소 목록, README, 주요 설정 파일, 폴더 구조, contribution 데이터를 가져와 규칙 기반 점수를 계산합니다.
이후 주요 코드 파일 품질, 커밋 diff, 언어 통계 등 더 깊은 분석을 추가하려면 위 파일들을 확장하면 됩니다.

### Gemini API 연결

```txt
backend/src/services/geminiSummary.service.ts
backend/src/services/githubCandidateAnalysis.service.ts
```

점수 계산은 `githubCandidateAnalysis.service.ts`의 DevHook Analysis Engine에서 규칙 기반으로 수행합니다.
Gemini는 점수 계산에 참여하지 않고, 프로젝트 설명과 계산된 점수/근거를 바탕으로 자연어 요약, 추천 이유, 보완점만 생성합니다.
Gemini 요청 실패 시에는 Rule-Based Summary로 자동 fallback 됩니다.

### DevHook Score 기준

```txt
Skill Match          35%  요구 기술을 실제로 사용한 근거
Project Fit          30%  프로젝트 설명과 README/저장소 설명의 유사도
Repository Quality   20%  README, 설정 파일, 테스트/린트/CI/CD/폴더 구조
Activity             15%  최근 GitHub contribution 기반 활동성
Star Bonus           +0~5 인정받은 저장소가 있을 때만 소폭 가산
```

### DB 연결

```txt
backend/src/services/projectWorkspace.service.ts
backend/prisma/schema.prisma
backend/src/types/analysis.types.ts
```

현재는 Prisma + SQLite로 프로젝트 폴더와 분석 결과를 저장합니다.
이후 MySQL로 전환하려면 `backend/prisma/schema.prisma`의 datasource provider와 `DATABASE_URL`을 MySQL 접속 문자열로 변경하면 됩니다.
