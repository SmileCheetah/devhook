"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import {
  BarChart3,
  CheckCircle2,
  Code2,
  Loader2,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react"
import {
  ApiError,
  analyzeCandidatesInWorkspace,
  analyzeProjectInWorkspace,
  createProject,
  listProjects,
  saveGithubUrls,
  updateProjectAnalysis,
} from "@/lib/analysis-api"
import type { CandidateAnalysis, ProjectAnalysis, ProjectWorkspace, RoleSkillSet } from "@/lib/analysis-types"
import {
  getScoreAccent,
  getScoreBarColor,
  getScoreBorderColor,
  getScoreColor,
  getScoreGradient,
  getScoreLabel,
} from "@/lib/score"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { filterCandidatesByRole } from "@/utils/filterCandidatesByRole"
import { groupCandidatesByRole } from "@/utils/groupCandidatesByRole"
import { getCandidateDisplayRole } from "@/utils/candidateRole"

type CandidateRole = "Frontend" | "Backend"

const candidateRoles: CandidateRole[] = ["Frontend", "Backend"]
const roleTechOptions = {
  Frontend: ["React", "React Native", "Next.js"],
  Backend: ["Spring", "Node.js", "Django"],
} as const

type EditableRole = keyof typeof roleTechOptions

const editableRoles = Object.keys(roleTechOptions) as EditableRole[]

const USER_FACING_ERRORS: Record<string, string> = {
  GITHUB_RATE_LIMIT: "GitHub API 요청 한도를 초과했어요. 잠시 후 다시 시도해 주세요.",
  GITHUB_USER_NOT_FOUND: "존재하지 않는 GitHub 계정이에요.",
  GITHUB_TOKEN_INVALID: "GitHub 인증에 문제가 있어요. 관리자에게 문의해주세요.",
  GITHUB_INVALID_URL: "올바른 GitHub 프로필 URL을 입력해주세요.",
  GITHUB_API_ERROR: "GitHub API 응답을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
}

const defaultNewProject = {
  name: "",
  description: "",
}

const defaultRoleSkillSets: RoleSkillSet[] = [
  { role: "Frontend", techStack: [] },
  { role: "Backend", techStack: [] },
]

function splitStacks(text: string) {
  return text
    .split(/[,/\n]/)
    .map((stack) => stack.trim())
    .filter(Boolean)
}

function getUserFacingErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.code) {
    return USER_FACING_ERRORS[error.code] ?? "요청 처리 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요."
  }

  return "지원자 분석에 실패했어요. 백엔드 서버 상태를 확인해주세요."
}

function getRoleSkillSets(project: ProjectWorkspace): RoleSkillSet[] {
  const roleSkillSets = project.projectAnalysis?.roleSkillSets ?? []

  if (roleSkillSets.length > 0) {
    return roleSkillSets
  }

  return [
    {
      role: project.form.role,
      techStack: splitStacks(project.form.techStacks)
    }
  ]
}

function getEditableRoleSkillSets(roleSkillSets: RoleSkillSet[]): RoleSkillSet[] {
  return editableRoles.map((role) => {
    const allowedStacks: readonly string[] = roleTechOptions[role]
    const currentRoleSkillSet = roleSkillSets.find((item) => item.role === role)
    const techStack = currentRoleSkillSet?.techStack.filter((stack) => allowedStacks.includes(stack)) ?? []

    return {
      role,
      techStack,
    }
  })
}

function getStacksForRole(project: ProjectWorkspace, role: string) {
  const roleSkillSets = getEditableRoleSkillSets(getRoleSkillSets(project))
  const matchedRole = roleSkillSets.find((item) => item.role === role)

  if (matchedRole && matchedRole.techStack.length > 0) {
    return matchedRole.techStack
  }

  return roleSkillSets.flatMap((item) => item.techStack)
}

function isValidGithubUrl(url: string) {
  return url.trim().startsWith("https://github.com/")
}

function getSkillMatchScore(candidate: CandidateAnalysis) {
  return candidate.scores.skillMatch
}

function getProjectFitScore(candidate: CandidateAnalysis) {
  return candidate.scores.projectFit ?? candidate.scores.skillMatch
}

function getRepositoryQualityScore(candidate: CandidateAnalysis) {
  return candidate.scores.repositoryQuality ?? candidate.scores.repoPower ?? 0
}

function getActivityScore(candidate: CandidateAnalysis) {
  return candidate.scores.activity ?? candidate.scores.consistency ?? 0
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<SkeletonCard title="대시보드를 불러오고 있어요" />}>
      <DashboardContent />
    </Suspense>
  )
}

function DashboardContent() {
  const [projects, setProjects] = useState<ProjectWorkspace[]>([])
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [newProject, setNewProject] = useState(defaultNewProject)
  const [draftRoleSkillSets, setDraftRoleSkillSets] = useState<RoleSkillSet[]>(defaultRoleSkillSets)
  const [candidateRole, setCandidateRole] = useState<CandidateRole>("Frontend")
  const [githubUrl, setGithubUrl] = useState("")
  const [activeCandidateUrl, setActiveCandidateUrl] = useState<string | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [projectSaving, setProjectSaving] = useState(false)
  const [candidateLoading, setCandidateLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function loadProjects() {
      try {
        const loadedProjects = await listProjects()
        setProjects(loadedProjects)
        setActiveProjectId(loadedProjects[0]?.id ?? null)
      } catch {
        setErrorMessage("프로젝트 목록을 불러오지 못했어요. 백엔드 서버가 실행 중인지 확인해주세요.")
      } finally {
        setInitialLoading(false)
      }
    }

    void loadProjects()
  }, [])

  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null
  const filteredCandidates = useMemo(
    () => filterCandidatesByRole(activeProject?.candidates ?? [], candidateRole),
    [activeProject?.candidates, candidateRole],
  )
  const activeCandidate =
    filteredCandidates.find((candidate) => candidate.githubUrl === activeCandidateUrl) ??
    filteredCandidates[0] ??
    null
  const bestCandidate = useMemo(
    () => [...filteredCandidates].sort((a, b) => b.devHookScore - a.devHookScore)[0],
    [filteredCandidates],
  )

  useEffect(() => {
    if (!activeProject) {
      setActiveCandidateUrl(null)
      return
    }

    const nextCandidates = filterCandidatesByRole(activeProject.candidates, candidateRole)
    const hasSelectedCandidate = nextCandidates.some((candidate) => candidate.githubUrl === activeCandidateUrl)

    if (!hasSelectedCandidate) {
      setActiveCandidateUrl(nextCandidates[0]?.githubUrl ?? null)
    }
  }, [activeCandidateUrl, activeProject, candidateRole])

  function replaceProject(nextProject: ProjectWorkspace) {
    setProjects((prev) => {
      const exists = prev.some((project) => project.id === nextProject.id)

      if (!exists) return [nextProject, ...prev]
      return prev.map((project) => (project.id === nextProject.id ? nextProject : project))
    })
    setActiveProjectId(nextProject.id)
  }

  async function handleCreateProject() {
    const name = newProject.name.trim()
    const description = newProject.description.trim()
    const roleSkillSets = draftRoleSkillSets.filter((item) => item.techStack.length > 0)

    if (!name || !description || roleSkillSets.length === 0) return

    setProjectSaving(true)
    setErrorMessage(null)

    try {
      const project = await createProject({ name, description })
      const stacks = roleSkillSets.flatMap((item) => item.techStack)
      const analyzedProject = await analyzeProjectInWorkspace(project.id, {
        description,
        techStacks: stacks,
        role: roleSkillSets[0]?.role === "Backend" ? "Backend" : "Frontend",
        duration: "MVP",
        roleSkillSets,
      })
      replaceProject(analyzedProject)
      setNewProject(defaultNewProject)
      setDraftRoleSkillSets(defaultRoleSkillSets)
    } catch {
      setErrorMessage("프로젝트 저장에 실패했어요. 백엔드 서버 상태를 확인해주세요.")
    } finally {
      setProjectSaving(false)
    }
  }

  async function handleAnalyzeCandidate() {
    if (!activeProject || !isValidGithubUrl(githubUrl)) return

    setCandidateLoading(true)
    setErrorMessage(null)

    try {
      const nextUrls = [...new Set([...activeProject.githubUrls.filter(isValidGithubUrl), githubUrl.trim()])]
      await saveGithubUrls(activeProject.id, nextUrls)
      const targetStacks = getStacksForRole(activeProject, candidateRole)
      const updatedProject = await analyzeCandidatesInWorkspace(
        activeProject.id,
        [githubUrl.trim()],
        candidateRole,
        targetStacks,
        activeProject.form.description,
      )
      replaceProject(updatedProject)
      setActiveCandidateUrl(githubUrl.trim())
      setGithubUrl("")
    } catch (error) {
      setErrorMessage(getUserFacingErrorMessage(error))
    } finally {
      setCandidateLoading(false)
    }
  }

  async function handleUpdateRoleSkillSets(nextRoleSkillSets: RoleSkillSet[]) {
    if (!activeProject?.projectAnalysis) return

    const nextAnalysis: ProjectAnalysis = {
      ...activeProject.projectAnalysis,
      roleSkillSets: nextRoleSkillSets,
      requiredStacks: [...new Set(nextRoleSkillSets.flatMap((item) => item.techStack))]
    }

    try {
      const updatedProject = await updateProjectAnalysis(activeProject.id, {
        projectAnalysis: nextAnalysis
      })
      replaceProject(updatedProject)
    } catch {
      setErrorMessage("기술 스택 저장에 실패했어요. 백엔드 서버 상태를 확인해주세요.")
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12 pt-2">
      <section className="space-y-3">
        <p className="inline-flex rounded-full bg-primary/10 px-4 py-2 text-sm font-black text-primary">
          프로젝트별 GitHub 지원자 분석
        </p>
        <h1 className="text-4xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">
          프로젝트에 맞는 팀원을 빠르게 비교하세요
        </h1>
        <p className="max-w-3xl text-lg leading-8 text-slate-600">
          프로젝트를 등록하고 지원자의 GitHub 링크를 입력하면, DevHook이 기술 적합도와 활동성을 분석해 선발 판단을 돕습니다.
        </p>
      </section>

      {errorMessage && (
        <Card className="border-red-100 bg-red-50 p-5 text-red-600">
          <p className="font-black">문제가 발생했어요</p>
          <p className="mt-1 text-sm">{errorMessage}</p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <ProjectListPanel
          activeProjectId={activeProjectId}
          loading={initialLoading}
          onCreateNew={() => setActiveProjectId(null)}
          onSelect={setActiveProjectId}
          projects={projects}
        />

        <div className="space-y-6">
          {!activeProject ? (
            <ProjectCreateCard
              draft={newProject}
              roleSkillSets={draftRoleSkillSets}
              loading={projectSaving}
              onChangeDraft={setNewProject}
              onChangeRoleSkillSets={setDraftRoleSkillSets}
              onSubmit={handleCreateProject}
            />
          ) : (
            <>
              <ProjectSummaryCard project={activeProject} onSaveRoleSkillSets={handleUpdateRoleSkillSets} />
              <CandidateAnalyzeCard
                githubUrl={githubUrl}
                loading={candidateLoading}
                role={candidateRole}
                onAnalyze={handleAnalyzeCandidate}
                onGithubUrlChange={setGithubUrl}
                onRoleChange={setCandidateRole}
              />

              {candidateLoading && <SkeletonCard title="지원자의 GitHub를 분석하고 있어요" />}

              {filteredCandidates.length > 0 && activeCandidate && (
                <section className="grid gap-6 xl:grid-cols-[340px_1fr]">
                  <CandidateListPanel
                    activeCandidateUrl={activeCandidate.githubUrl}
                    candidates={filteredCandidates}
                    onSelect={setActiveCandidateUrl}
                    roleSkillSets={getRoleSkillSets(activeProject)}
                  />
                  <CandidateAnalysisCard candidate={activeCandidate} role={candidateRole} />
                </section>
              )}

              {activeProject.candidates.length > 0 && filteredCandidates.length === 0 && (
                <Card className="rounded-[2rem] border-dashed border-border bg-white p-8 text-center shadow-sm">
                  <p className="text-lg font-black">{candidateRole} 지원자가 아직 없어요</p>
                  <p className="mt-2 text-sm font-semibold text-slate-500">
                    위 입력창에서 {candidateRole} 포지션으로 GitHub 링크를 분석하면 이곳에 표시됩니다.
                  </p>
                </Card>
              )}

              {filteredCandidates.length >= 2 && (
                <CandidateCompareSection candidates={filteredCandidates} role={candidateRole} />
              )}

              {bestCandidate && (
                <FinalRecommendationCard candidate={bestCandidate} projectName={activeProject.name} role={candidateRole} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function ProjectListPanel({
  activeProjectId,
  loading,
  onCreateNew,
  onSelect,
  projects,
}: {
  activeProjectId: string | null
  loading: boolean
  onCreateNew: () => void
  onSelect: (id: string) => void
  projects: ProjectWorkspace[]
}) {
  return (
    <aside className="h-fit rounded-[1.75rem] border border-border bg-card p-5 shadow-sm lg:sticky lg:top-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="devhook-primary-gradient flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg shadow-sky-200">
          <Sparkles className="h-6 w-6" />
        </div>
        <div>
          <p className="text-2xl font-black leading-none">DevHook AI</p>
          <p className="mt-2 text-sm font-semibold text-slate-500">기술 인재 분석</p>
        </div>
      </div>

      <Button className="h-13 w-full rounded-2xl text-base font-black" onClick={onCreateNew}>
        <Plus className="mr-2 h-5 w-5" />새 프로젝트
      </Button>

      <div className="my-5 h-px bg-border" />

      <p className="text-sm font-black text-slate-500">프로젝트 목록</p>
      <div className="mt-3 space-y-2">
        {loading ? (
          <>
            <div className="h-16 animate-pulse rounded-2xl bg-muted" />
            <div className="h-16 animate-pulse rounded-2xl bg-muted" />
          </>
        ) : projects.length === 0 ? (
          <p className="rounded-2xl bg-muted/60 p-4 text-sm leading-6 text-slate-500">
            아직 저장된 프로젝트가 없습니다.
          </p>
        ) : (
          projects.map((project) => (
            <button
              key={project.id}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                activeProjectId === project.id
                  ? "border-transparent devhook-primary-gradient text-primary-foreground shadow-lg shadow-sky-200"
                  : "border-border bg-white text-slate-700 hover:border-primary/40 hover:bg-primary/5"
              }`}
              onClick={() => onSelect(project.id)}
            >
              <p className="truncate font-black">{project.name}</p>
              <p className={`mt-1 truncate text-xs ${activeProjectId === project.id ? "text-white/80" : "text-slate-500"}`}>
                후보 {project.candidates.length}명 분석됨
              </p>
            </button>
          ))
        )}
      </div>

      <div className="my-5 h-px bg-border" />

      <p className="text-sm font-black text-slate-500">분석 메뉴</p>
      <div className="mt-3 space-y-2 text-sm font-semibold text-slate-600">
        <a className="block rounded-xl px-3 py-2 hover:bg-muted" href="#candidate-analysis">지원자 분석</a>
        <a className="block rounded-xl px-3 py-2 hover:bg-muted" href="#candidate-compare">후보 비교</a>
        <a className="block rounded-xl px-3 py-2 hover:bg-muted" href="#final-report">분석 리포트</a>
      </div>
    </aside>
  )
}

function ProjectCreateCard({
  draft,
  roleSkillSets,
  loading,
  onChangeDraft,
  onChangeRoleSkillSets,
  onSubmit,
}: {
  draft: typeof defaultNewProject
  roleSkillSets: RoleSkillSet[]
  loading: boolean
  onChangeDraft: (draft: typeof defaultNewProject) => void
  onChangeRoleSkillSets: (sets: RoleSkillSet[]) => void
  onSubmit: () => void
}) {
  const canSubmit = draft.name.trim() && draft.description.trim() && roleSkillSets.some(item => item.techStack.length > 0)

  function toggleStack(role: EditableRole, stack: string) {
    onChangeRoleSkillSets(
      roleSkillSets.map((item) => {
        if (item.role !== role) return item

        const selected = item.techStack.includes(stack)
        return {
          ...item,
          techStack: selected ? item.techStack.filter((value) => value !== stack) : [...item.techStack, stack],
        }
      }),
    )
  }

  return (
    <Card className="rounded-[2rem] border-border bg-card p-8 shadow-sm">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="text-3xl font-black">어떤 프로젝트를 만들고 있나요?</CardTitle>
        <p className="mt-3 leading-7 text-slate-600">
          프로젝트 설명과 필요한 역할을 입력하면, 이후 지원자의 GitHub를 기준에 맞춰 분석할 수 있습니다.
        </p>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        <label className="block space-y-2">
          <span className="font-black">프로젝트명</span>
          <input
            className="h-14 w-full rounded-2xl border border-border bg-white px-5 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            placeholder="예) AI기반 관광 추천 플랫폼 DevHook"
            value={draft.name}
            onChange={(event) => onChangeDraft({ ...draft, name: event.target.value })}
          />
        </label>

        <label className="block space-y-2">
          <span className="font-black">프로젝트 설명</span>
          <textarea
            className="min-h-40 w-full rounded-2xl border border-border bg-white p-5 leading-7 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            placeholder="예) Gemini API를 이용해 여행 코스를 짜주고, Next.js와 Spring Boot 기반으로 사용자에게 추천하는 웹 플랫폼을 만들고 있습니다."
            value={draft.description}
            onChange={(event) => onChangeDraft({ ...draft, description: event.target.value })}
          />
        </label>

        <div className="space-y-2">
          <p className="font-black">필요한 역할 및 기술 스택</p>
          <div className="rounded-2xl bg-muted/50 p-5">
            <RoleSkillSetEditor roleSkillSets={roleSkillSets} onToggleStack={toggleStack} />
          </div>
        </div>

        <Button className="h-14 w-full rounded-2xl text-lg font-black" disabled={loading || !canSubmit} onClick={onSubmit}>
          {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Sparkles className="mr-2 h-5 w-5" />}
          프로젝트 저장하고 지원자 분석하기
        </Button>
      </CardContent>
    </Card>
  )
}

function RoleSkillSetEditor({
  roleSkillSets,
  onToggleStack,
  isEditing = true
}: {
  roleSkillSets: RoleSkillSet[]
  onToggleStack: (role: EditableRole, stack: string) => void,
  isEditing?: boolean
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {editableRoles.map((role) => {
        const selectedStacks = roleSkillSets.find((item) => item.role === role)?.techStack ?? []

        return (
          <div key={role} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-black text-primary">{role}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {roleTechOptions[role].map((stack) => {
                const selected = selectedStacks.includes(stack)

                if (!isEditing) {
                  return (
                    <span
                      key={stack}
                      className={`rounded-full px-3 py-1 text-sm font-semibold ${
                        selected ? "bg-primary text-white" : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {stack}
                    </span>
                  )
                }

                return (
                  <button
                    key={stack}
                    className={`rounded-full px-4 py-2 text-sm font-black transition hover:scale-[1.03] ${
                      selected
                        ? "bg-primary text-white shadow-sm shadow-primary/20"
                        : "bg-slate-100 text-slate-600 hover:bg-primary/10 hover:text-primary"
                    }`}
                    type="button"
                    onClick={() => onToggleStack(role, stack)}
                  >
                    {stack}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ProjectSummaryCard({
  onSaveRoleSkillSets,
  project,
}: {
  onSaveRoleSkillSets: (roleSkillSets: RoleSkillSet[]) => Promise<void>
  project: ProjectWorkspace
}) {
  const roleSkillSets = getEditableRoleSkillSets(getRoleSkillSets(project))
  const [editing, setEditing] = useState(false)
  const [draftRoleSkillSets, setDraftRoleSkillSets] = useState<RoleSkillSet[]>(roleSkillSets)

  useEffect(() => {
    setDraftRoleSkillSets(roleSkillSets)
  }, [project.id, project.projectAnalysis])

  async function handleSaveRoleSkillSets() {
    await onSaveRoleSkillSets(draftRoleSkillSets)
    setEditing(false)
  }

  function toggleStack(role: EditableRole, stack: string) {
    setDraftRoleSkillSets((prev) =>
      prev.map((item) => {
        if (item.role !== role) return item

        const selected = item.techStack.includes(stack)

        return {
          ...item,
          techStack: selected ? item.techStack.filter((value) => value !== stack) : [...item.techStack, stack],
        }
      }),
    )
  }

  return (
    <Card className="rounded-[2rem] border-primary/10 bg-card p-7 shadow-sm">
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-black text-primary">선택된 프로젝트</p>
          <h2 className="mt-2 text-3xl font-black">{project.name}</h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-600">{project.form.description}</p>
        </div>
        <div className="devhook-primary-soft-gradient rounded-2xl px-5 py-4 text-center text-primary">
          <p className="text-sm font-black">분석 후보</p>
          <p className="text-3xl font-black">{project.candidates.length}</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <div className="rounded-2xl bg-muted/50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-black">역할별 기술 기준</p>
            <Button className="h-10 rounded-xl px-4 text-sm font-black" variant="outline" onClick={() => setEditing((value) => !value)}>
              {editing ? "수정 취소" : "기술 스택 수정"}
            </Button>
          </div>

          <div className="mt-4">
            <RoleSkillSetEditor 
              roleSkillSets={editing ? draftRoleSkillSets : roleSkillSets}
              onToggleStack={toggleStack}
              isEditing={editing}
            />
          </div>

          {editing && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button className="h-11 rounded-xl px-5 font-black" onClick={handleSaveRoleSkillSets}>
                저장하기
              </Button>
              <Button
                className="h-11 rounded-xl px-5 font-black"
                variant="outline"
                onClick={() => {
                  setDraftRoleSkillSets(roleSkillSets)
                  setEditing(false)
                }}
              >
                취소
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

function CandidateAnalyzeCard({
  githubUrl,
  loading,
  onAnalyze,
  onGithubUrlChange,
  onRoleChange,
  role,
}: {
  githubUrl: string
  loading: boolean
  onAnalyze: () => void
  onGithubUrlChange: (url: string) => void
  onRoleChange: (role: CandidateRole) => void
  role: CandidateRole
}) {
  const canAnalyze = isValidGithubUrl(githubUrl)

  return (
    <Card id="candidate-analysis" className="rounded-[2rem] border-border bg-card p-8 shadow-sm">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="flex items-center gap-3 text-3xl font-black">
          <Code2 className="h-7 w-7 text-primary" />
          지원자의 GitHub를 분석해볼까요?
        </CardTitle>
        <p className="mt-3 leading-7 text-slate-600">
          선택한 프로젝트 기준으로 지원자의 기술 적합도와 활동성을 분석합니다.
        </p>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        <label className="block space-y-2">
          <span className="font-black">지원 포지션</span>
          <select
            className="h-14 w-full rounded-2xl border border-border bg-white px-5 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            value={role}
            onChange={(event) => onRoleChange(event.target.value as CandidateRole)}
          >
            {candidateRoles.map((roleOption) => (
              <option key={roleOption} value={roleOption}>{roleOption}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="font-black">GitHub 링크</span>
          <input
            className="h-14 w-full rounded-2xl border border-border bg-white px-5 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            placeholder="https://github.com/username"
            value={githubUrl}
            onChange={(event) => onGithubUrlChange(event.target.value)}
          />
          {githubUrl && !canAnalyze && (
            <p className="text-sm font-semibold text-red-500">https://github.com/ 으로 시작하는 URL을 입력해주세요.</p>
          )}
        </label>

        <Button className="h-14 w-full rounded-2xl text-lg font-black" disabled={loading || !canAnalyze} onClick={onAnalyze}>
          {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <CheckCircle2 className="mr-2 h-5 w-5" />}
          이 지원자 분석하기
        </Button>
      </CardContent>
    </Card>
  )
}

function CandidateListPanel({
  activeCandidateUrl,
  candidates,
  onSelect,
  roleSkillSets,
}: {
  activeCandidateUrl: string
  candidates: CandidateAnalysis[]
  onSelect: (githubUrl: string) => void
  roleSkillSets: RoleSkillSet[]
}) {
  const groupedCandidates = groupCandidatesByRole(candidates, roleSkillSets)
  const bestCandidateUrl = [...candidates].sort((a, b) => b.devHookScore - a.devHookScore)[0]?.githubUrl

  return (
    <Card className="h-fit rounded-[2rem] border-border bg-card p-5 shadow-sm xl:sticky xl:top-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="flex items-center gap-3 text-2xl font-black">
          <Users className="h-6 w-6 text-primary" />
          지원자 목록
        </CardTitle>
        <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
          지원자를 선택하면 오른쪽에서 상세 분석을 크게 볼 수 있습니다.
        </p>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        {groupedCandidates.map((group) => (
          <div key={group.role} className="space-y-3">
            <p className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
              {group.role} · {group.candidates.length}명
            </p>
            {group.candidates.map((candidate) => {
              const isActive = candidate.githubUrl === activeCandidateUrl
              const isBest = candidate.githubUrl === bestCandidateUrl

              return (
                <button
                  key={candidate.githubUrl}
                  className={`w-full rounded-3xl border p-4 text-left transition ${
                    isActive
                      ? "border-transparent devhook-primary-gradient text-white shadow-xl shadow-sky-200"
                      : "border-border bg-white hover:border-primary/40 hover:bg-primary/5"
                  }`}
                  onClick={() => onSelect(candidate.githubUrl)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-black">{candidate.username}</p>
                      <p className={`mt-1 truncate text-xs font-semibold ${isActive ? "text-white/75" : "text-slate-500"}`}>
                        {getCandidateDisplayRole(candidate, "지원자")}
                      </p>
                    </div>
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black ${
                        isActive ? "bg-white text-primary" : `bg-gradient-to-br ${getScoreAccent(candidate.devHookScore)}`
                      }`}
                    >
                      {candidate.devHookScore}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {isBest && (
                      <span className={`rounded-full px-3 py-1 text-xs font-black ${isActive ? "bg-white/20" : "bg-emerald-50 text-emerald-700"}`}>
                        추천 후보
                      </span>
                    )}
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${isActive ? "bg-white/20" : getScoreColor(candidate.devHookScore)}`}>
                      {getScoreLabel(candidate.devHookScore)}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function CandidateAnalysisCard({ candidate, role }: { candidate: CandidateAnalysis; role: CandidateRole }) {
  const displayRole = getCandidateDisplayRole(candidate, role)
  const githubStats = candidate.githubStats

  return (
    <Card className={`rounded-[2.25rem] ${getScoreBorderColor(candidate.devHookScore)} bg-card p-8 shadow-sm transition duration-200 hover:shadow-xl md:p-10`}>
      <CardHeader className="px-0 pt-0">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-base font-black text-primary">{displayRole} 지원자</p>
            <CardTitle className="mt-3 text-4xl font-black tracking-[-0.04em] md:text-5xl">{candidate.username}</CardTitle>
            <a className="mt-3 block text-base font-semibold text-primary" href={candidate.githubUrl} target="_blank">
              {candidate.githubUrl}
            </a>
          </div>
          <div
            className="rounded-[2rem] px-8 py-6 text-center text-slate-950 shadow-inner"
            style={{ background: getScoreGradient(candidate.devHookScore) }}
          >
            <p className="text-sm font-black">DevHook Score</p>
            <p className="text-6xl font-black tracking-[-0.06em]">{candidate.devHookScore}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 px-0 pb-0">
        <span className={`inline-flex rounded-full px-3 py-1 text-sm font-black ${getScoreColor(candidate.devHookScore)}`}>
          {getScoreLabel(candidate.devHookScore)}
        </span>
        <ScoreBar label="Skill Match" score={getSkillMatchScore(candidate)} />
        <ScoreBar label="Project Fit" score={getProjectFitScore(candidate)} />
        <ScoreBar label="Repository Quality" score={getRepositoryQualityScore(candidate)} />
        <ScoreBar label="Activity" score={getActivityScore(candidate)} />
        {(candidate.scores.starBonus ?? 0) > 0 && (
          <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm font-black text-amber-700">
            Star Bonus +{candidate.scores.starBonus}
          </div>
        )}
        {githubStats && (
          <div className="grid gap-4 rounded-[1.75rem] bg-muted/50 p-6 text-base font-semibold text-slate-700 sm:grid-cols-2">
            <span>공개 저장소 {githubStats.publicRepos}개</span>
            <span>최근 활동 저장소 {githubStats.recentlyUpdatedRepos}개</span>
            <span>Stars {githubStats.totalStars}</span>
            <span>README 분석 {githubStats.readmeAnalyzedRepos}개</span>
            <span>주요 언어 {githubStats.primaryLanguages.join(", ") || "확인 어려움"}</span>
          </div>
        )}
        {githubStats?.contributions && (
          <div className="rounded-[1.75rem] bg-gradient-to-br from-white to-slate-50 p-6 ring-1 ring-slate-100">
            <h4 className="text-lg font-black">GitHub Contribution 근거</h4>
            <div className="mt-4 grid gap-3 text-sm font-semibold text-slate-600 sm:grid-cols-3">
              <ContributionWindow title="최근 30일" data={githubStats.contributions.recent} />
              <ContributionWindow title="최근 90일" data={githubStats.contributions.mid} />
              <ContributionWindow title="최근 180일" data={githubStats.contributions.longterm} />
            </div>
          </div>
        )}
        <InfoParagraph title="AI 요약" text={candidate.summary} />
        {candidate.evidence && candidate.evidence.length > 0 && (
          <InfoList
            title="기술 근거"
            items={candidate.evidence.map((item) =>
              item.repositories.length > 0
                ? `${item.stack}: ${item.repositories.join(", ")}`
                : `${item.stack}: 명확한 근거 부족`,
            )}
          />
        )}
        {githubStats?.topRepositories && githubStats.topRepositories.length > 0 && (
          <InfoList
            title="대표 저장소"
            items={githubStats.topRepositories.map(
              (repo) => `${repo.name} · ${repo.language ?? "언어 미확인"} · ⭐ ${repo.stars}`,
            )}
          />
        )}
        <InfoList title="추천 이유" items={candidate.reasons} />
        <InfoList title="보완점" items={candidate.improvements ?? ["저장소 상세 코드 리뷰와 협업 경험 확인이 필요합니다."]} />
        {candidate.scorePolicy && (
          <InfoList
            title="점수 기준"
            items={[
              `Skill Match: ${candidate.scorePolicy.skillMatch}`,
              `Project Fit: ${candidate.scorePolicy.projectFit ?? "프로젝트 설명과 README/저장소 설명의 유사도를 기준으로 계산합니다."}`,
              `Repository Quality: ${candidate.scorePolicy.repositoryQuality ?? candidate.scorePolicy.repoPower ?? "README, 설정 파일, 폴더 구조, 테스트/CI 신호를 기준으로 계산합니다."}`,
              `Activity: ${candidate.scorePolicy.activity}`,
              `Star Bonus: ${candidate.scorePolicy.starBonus ?? "Star가 있는 저장소를 소폭 가산합니다."}`,
            ]}
          />
        )}
      </CardContent>
    </Card>
  )
}

function ContributionWindow({
  title,
  data,
}: {
  title: string
  data: { commits: number; pullRequests: number; reviews: number; issues: number }
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="font-black text-slate-900">{title}</p>
      <p className="mt-2">커밋 {data.commits}개</p>
      <p>PR {data.pullRequests}개</p>
      <p>리뷰 {data.reviews}개</p>
      <p>이슈 {data.issues}개</p>
    </div>
  )
}

function CandidateCompareSection({ candidates, role }: { candidates: CandidateAnalysis[]; role: string }) {
  const sortedCandidates = [...candidates].sort((a, b) => b.devHookScore - a.devHookScore)
  const metrics = [
    ["DevHook Score", (candidate: CandidateAnalysis) => candidate.devHookScore],
    ["Skill Match", getSkillMatchScore],
    ["Project Fit", getProjectFitScore],
    ["Repository Quality", getRepositoryQualityScore],
    ["Activity", getActivityScore],
    ["Star Bonus", (candidate: CandidateAnalysis) => candidate.scores.starBonus ?? 0],
  ] as const

  return (
    <Card id="candidate-compare" className="rounded-[2rem] border-border bg-card p-7 shadow-sm">
      <CardHeader className="px-0 pt-0">
        <CardTitle className="flex items-center gap-3 text-3xl font-black">
          <BarChart3 className="h-7 w-7 text-primary" />
          {role} 후보 비교
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto px-0 pb-0">
        <table className="w-full min-w-[680px] border-separate border-spacing-y-2 text-left">
          <thead>
            <tr className="text-sm text-slate-500">
              <th className="px-4 py-2">항목</th>
              {sortedCandidates.map((candidate, index) => (
                <th key={candidate.githubUrl} className="px-4 py-2 text-right">
                  {candidate.username}
                  {index === 0 && <span className="ml-2 rounded-full bg-emerald-500 px-2 py-1 text-xs text-white">추천</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map(([label, getter]) => (
              <tr key={label} className="rounded-2xl bg-muted/50">
                <td className="rounded-l-2xl px-4 py-4 font-black">{label}</td>
                {sortedCandidates.map((candidate, index) => (
                  <td
                    key={candidate.githubUrl}
                    className={`px-4 py-4 text-right font-black ${index === 0 ? "text-emerald-600" : "text-slate-700"} last:rounded-r-2xl`}
                  >
                    {getter(candidate)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

function FinalRecommendationCard({
  candidate,
  projectName,
  role,
}: {
  candidate: CandidateAnalysis
  projectName: string
  role: string
}) {
  return (
    <Card id="final-report" className="rounded-[2rem] border-emerald-100 bg-gradient-to-br from-emerald-50 via-sky-50 to-card p-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-white">
          <Trophy className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-black text-emerald-600">추천 후보</p>
          <h2 className="mt-2 text-3xl font-black">{candidate.username}</h2>
          <p className="mt-4 max-w-3xl leading-8 text-slate-600">
            {projectName} 프로젝트의 {role} 포지션 후보 중 프로젝트 적합도와 기술 근거가 가장 높으며, 저장소 품질과 최근 활동성도 함께 검토할 만합니다.
            현재 후보 중 우선 인터뷰 대상으로 추천합니다.
          </p>
        </div>
      </div>
    </Card>
  )
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl bg-muted/50 p-5">
      <p className="font-black">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-slate-700">
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

function InfoParagraph({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl bg-muted/50 p-5">
      <p className="font-black">{title}</p>
      <p className="mt-2 leading-7 text-slate-600">{text}</p>
    </div>
  )
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="font-black">{score}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: getScoreBarColor(score) }} />
      </div>
    </div>
  )
}

function SkeletonCard({ title }: { title: string }) {
  return (
    <Card className="rounded-[2rem] border-border bg-card p-6 shadow-sm">
      <p className="font-black text-muted-foreground">{title}</p>
      <div className="mt-6 space-y-4">
        <div className="h-8 animate-pulse rounded-full bg-muted" />
        <div className="h-24 animate-pulse rounded-3xl bg-muted" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-16 animate-pulse rounded-2xl bg-muted" />
          <div className="h-16 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    </Card>
  )
}
