# DevHook 발표 정리

## 1. 프로젝트 한 줄 소개

DevHook은 프로젝트별로 지원자의 GitHub 링크를 분석해서 기술 적합도, 활동성, 저장소 완성도, 꾸준함을 점수화하고 팀장의 팀원 선발 판단을 돕는 서비스입니다.

## 2. 해결하려는 문제

- GitHub 링크만 보고 지원자의 실력을 판단하기 어렵습니다.
- 커밋 수나 저장소 수만으로 프로젝트 적합도를 알기 어렵습니다.
- 여러 지원자를 같은 기준으로 비교하기 어렵습니다.

## 3. 현재 구현된 핵심 흐름

```txt
프로젝트 생성
↓
프로젝트 기준 기술스택 저장
↓
지원 포지션 선택
↓
지원자 GitHub URL 입력
↓
GitHub 공개 API로 사용자/저장소/README 수집
↓
DevHook Score 계산
↓
지원자 카드와 비교 표 표시
↓
프로젝트별 분석 결과 DB 저장
```

## 4. 백엔드 구조

```txt
backend/src
├── app.ts
├── server.ts
├── routes
├── controllers
├── services
└── types
```

역할:

- `routes`: API 주소를 나눕니다.
- `controllers`: 요청과 응답을 처리합니다.
- `services`: 실제 비즈니스 로직을 처리합니다.
- `types`: 프론트와 백엔드가 공유하는 데이터 구조를 정의합니다.
- `prisma/schema.prisma`: DB 테이블 구조를 정의합니다.

## 5. 주요 API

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
```

## 6. GitHub 분석 로직

`githubClient.service.ts`에서 GitHub 공개 API를 호출합니다.

가져오는 데이터:

- GitHub 프로필
- 공개 저장소 목록
- 대표 저장소 README
- 저장소 언어
- stars, forks
- 최근 업데이트 날짜

`githubCandidateAnalysis.service.ts`에서 분석 점수를 계산합니다.

## 7. DevHook Score 기준

100점 기준으로 아래 항목을 가중합합니다.

```txt
Skill Match  40%
Activity     20%
Repo Power   25%
Consistency  15%
```

각 항목 의미:

- `Skill Match`: 프로젝트 요구 기술과 GitHub 저장소/README/언어/토픽의 일치도
- `Activity`: 최근 GitHub 활동성
- `Repo Power`: 저장소 수, stars, forks, README, 저장소 규모
- `Consistency`: 90일/180일 기준 꾸준한 업데이트 여부

## 8. DB 저장 구조

현재는 Prisma + SQLite를 사용합니다.

저장되는 데이터:

- 프로젝트 이름
- 프로젝트 설명
- 프로젝트 입력 폼
- GitHub URL 목록
- 프로젝트 분석 결과
- 지원자 분석 결과

현재 DB 모델은 MVP 단계라 `Project` 테이블 하나에 JSON 문자열로 저장합니다.
나중에 확장할 때는 `Project`, `Candidate`, `AnalysisResult` 테이블로 분리할 수 있습니다.

## 9. 프론트엔드 구조

프론트는 Next.js 기반입니다.

핵심 화면:

- 랜딩 페이지
- 대시보드
- 프로젝트 생성
- 지원자 분석
- 후보 비교
- 최종 추천 카드

## 10. 데모 시나리오

1. 백엔드 실행

```bash
cd devhook/backend
npm run dev
```

2. 프론트엔드 실행

```bash
cd devhook/frontend
npm run dev
```

3. 화면에서 프로젝트 생성

예시:

```txt
관광 플랫폼
React와 Spring Boot 기반 관광 추천 서비스를 만들고 있습니다.
```

4. 지원 포지션 선택

```txt
Frontend
```

5. GitHub URL 입력

```txt
https://github.com/vercel
```

6. 분석 결과 확인

- DevHook Score
- 기술 근거
- 대표 저장소
- 추천 이유
- 보완점
- 후보 비교

## 11. 현재 한계

- 실제 AI API는 아직 연결하지 않았습니다.
- GitHub OAuth 없이 공개 데이터만 분석합니다.
- DB는 MySQL이 아니라 로컬 SQLite입니다.
- 세부 커밋 내용이나 코드 품질 분석은 아직 하지 않습니다.

## 12. 다음 확장 계획

- OpenAI 또는 Claude API로 자연어 분석 고도화
- MySQL 전환
- Prisma 모델 분리
- GitHub OAuth
- 분석 리포트 PDF 또는 PPT 출력
- 지원자별 상세 저장소 코드 리뷰 기능

