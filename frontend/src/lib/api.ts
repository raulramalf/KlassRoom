export type Role = 'STUDENT' | 'TEACHER'
export interface User { id: number; name: string; email: string; role: Role }
export interface AuthResponse { token: string; user: User }
export interface Course {
  id: number; title: string; description: string | null
  teacherName: string; joinCode: string | null; studentCount: number
}
export type StepStatus = 'MASTERED' | 'IN_PROGRESS' | 'UNLOCKED' | 'LOCKED'
export interface PathStep {
  id: number; title: string; description: string | null; position: number
  masteryThreshold: number; status: StepStatus; scorePercent: number | null; assignmentCount: number
}
export interface Submission {
  id: number; assignmentId: number; studentId: number; studentName: string
  content: string; submittedAt: string; grade: number | null
  feedback: string | null; gradedAt: string | null
}
export interface Assignment {
  id: number; title: string; description: string | null; dueDate: string; maxPoints: number
  competencyId: number | null; competencyTitle: string | null; locked: boolean
  submission: Submission | null
}
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH'
export interface Risk {
  studentId: number; studentName: string; riskScore: number; level: RiskLevel
  avgGradePercent: number | null; overdueCount: number; missingCount: number
  daysSinceActivity: number; factors: string[]
}
export interface ChatMessage {
  id: number; courseId: number; senderId: number; senderName: string; content: string; createdAt: string
}

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
// Navegador en dev: vacío (proxy de Vite). Vercel: URL del backend. App de escritorio sin URL: backend local.
export const API_BASE: string = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') || (isTauri ? 'http://localhost:8080' : '')
const TOKEN_KEY = 'klassroom.token'

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t: string) => { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* sin storage */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY) } catch { /* sin storage */ } },
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn }

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = tokenStore.get()
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401 && token && !path.startsWith('/api/auth/')) onUnauthorized()
  if (!res.ok) {
    let msg = `Error ${res.status}`
    try { msg = (await res.json()).message ?? msg } catch { /* sin cuerpo */ }
    throw new ApiError(res.status, msg)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export const api = {
  login: (email: string, password: string) => request<AuthResponse>('POST', '/api/auth/login', { email, password }),
  register: (name: string, email: string, password: string, role: Role) =>
    request<AuthResponse>('POST', '/api/auth/register', { name, email, password, role }),
  me: () => request<User>('GET', '/api/me'),
  courses: () => request<Course[]>('GET', '/api/courses'),
  course: (id: number) => request<Course>('GET', `/api/courses/${id}`),
  createCourse: (title: string, description: string) => request<Course>('POST', '/api/courses', { title, description }),
  joinCourse: (joinCode: string) => request<Course>('POST', '/api/courses/join', { joinCode }),
  path: (id: number) => request<PathStep[]>('GET', `/api/courses/${id}/path`),
  addCompetency: (id: number, title: string, description: string, masteryThreshold: number) =>
    request<PathStep>('POST', `/api/courses/${id}/competencies`, { title, description, masteryThreshold }),
  assignments: (id: number) => request<Assignment[]>('GET', `/api/courses/${id}/assignments`),
  createAssignment: (id: number, a: { title: string; description: string; dueDate: string; maxPoints: number; competencyId: number | null }) =>
    request<Assignment>('POST', `/api/courses/${id}/assignments`, a),
  submit: (assignmentId: number, content: string) =>
    request<Submission>('POST', `/api/assignments/${assignmentId}/submissions`, { content }),
  submissions: (assignmentId: number) => request<Submission[]>('GET', `/api/assignments/${assignmentId}/submissions`),
  grade: (submissionId: number, grade: number, feedback: string) =>
    request<Submission>('PUT', `/api/submissions/${submissionId}/grade`, { grade, feedback }),
  risk: (id: number) => request<Risk[]>('GET', `/api/courses/${id}/analytics/risk`),
  messages: (id: number) => request<ChatMessage[]>('GET', `/api/courses/${id}/messages`),
}
