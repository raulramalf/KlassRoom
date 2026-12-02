export type Role = 'STUDENT' | 'TEACHER'
export interface User { id: number; name: string; email: string; role: Role }
export interface AuthResponse { token: string; user: User }
export interface Course {
  id: number; title: string; description: string | null
  teacherName: string; joinCode: string | null; studentCount: number
  color: string; section: string | null; archived: boolean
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
export type PostType = 'ANNOUNCEMENT' | 'MATERIAL'
export interface Comment { id: number; authorId: number; authorName: string; content: string; createdAt: string }
export interface Post {
  id: number; type: PostType; title: string | null; content: string; linkUrl: string | null
  authorId: number; authorName: string; createdAt: string; comments: Comment[]
}
export interface People { teacher: User; students: User[] }
export type CellStatus = 'GRADED' | 'SUBMITTED' | 'MISSING' | 'PENDING'
export interface GradebookColumn { assignmentId: number; title: string; maxPoints: number; dueDate: string }
export interface GradebookCell { assignmentId: number; submissionId: number | null; grade: number | null; status: CellStatus }
export interface GradebookRow { studentId: number; studentName: string; averagePercent: number | null; cells: GradebookCell[] }
export interface Gradebook { columns: GradebookColumn[]; rows: GradebookRow[]; classAveragePercent: number | null }
export interface MyGradeItem {
  assignmentId: number; title: string; maxPoints: number; dueDate: string
  competencyTitle: string | null; status: CellStatus; grade: number | null; feedback: string | null
}
export interface MyGrades { averagePercent: number | null; items: MyGradeItem[] }
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED'
export interface AttendanceRow { studentId: number; studentName: string; status: AttendanceStatus | null; note: string | null }
export interface AttendanceSheet { date: string; rows: AttendanceRow[] }
export interface AttendanceEntry { studentId: number; status: AttendanceStatus; note?: string }
export interface AttendanceSummaryRow {
  studentId: number; studentName: string; present: number; late: number; absent: number
  excused: number; sessions: number; attendancePercent: number | null
}
export interface MyAttendance {
  present: number; late: number; absent: number; excused: number; sessions: number
  attendancePercent: number | null; items: { date: string; status: AttendanceStatus; note: string | null }[]
}
export type EventKind = 'EXAM' | 'CLASS' | 'MEETING' | 'OTHER'
export interface CalendarItem {
  id: string; source: 'ASSIGNMENT' | 'EVENT'; courseId: number; courseTitle: string; courseColor: string
  title: string; detail: string | null; at: string; eventKind: EventKind | null; refId: number
}
export interface TodoItem {
  kind: 'SUBMIT' | 'GRADE'; courseId: number; courseTitle: string; courseColor: string
  assignmentId: number; title: string; dueDate: string; overdue: boolean; pendingCount: number
}
export interface AppNotification {
  id: number; courseId: number | null; title: string; body: string | null; link: string | null
  createdAt: string; read: boolean
}
export interface Notifications { unread: number; items: AppNotification[] }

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
  courses: (archived = false) => request<Course[]>('GET', `/api/courses?archived=${archived}`),
  course: (id: number) => request<Course>('GET', `/api/courses/${id}`),
  createCourse: (c: { title: string; description: string; color: string; section: string }) =>
    request<Course>('POST', '/api/courses', c),
  updateCourse: (id: number, c: { title: string; description: string; color: string; section: string }) =>
    request<Course>('PUT', `/api/courses/${id}`, c),
  archiveCourse: (id: number, value: boolean) => request<Course>('POST', `/api/courses/${id}/archive?value=${value}`),
  leaveCourse: (id: number) => request<void>('DELETE', `/api/courses/${id}/membership`),
  removeStudent: (id: number, studentId: number) => request<void>('DELETE', `/api/courses/${id}/students/${studentId}`),
  people: (id: number) => request<People>('GET', `/api/courses/${id}/people`),
  stream: (id: number) => request<Post[]>('GET', `/api/courses/${id}/stream`),
  publish: (id: number, p: { type: PostType; title: string; content: string; linkUrl: string }) =>
    request<Post>('POST', `/api/courses/${id}/stream`, p),
  deletePost: (id: number) => request<void>('DELETE', `/api/posts/${id}`),
  comment: (postId: number, content: string) => request<Comment>('POST', `/api/posts/${postId}/comments`, { content }),
  deleteComment: (id: number) => request<void>('DELETE', `/api/comments/${id}`),
  gradebook: (id: number) => request<Gradebook>('GET', `/api/courses/${id}/gradebook`),
  myGrades: (id: number) => request<MyGrades>('GET', `/api/courses/${id}/my-grades`),
  attendanceSheet: (id: number, date: string) => request<AttendanceSheet>('GET', `/api/courses/${id}/attendance?date=${date}`),
  saveAttendance: (id: number, date: string, entries: AttendanceEntry[]) =>
    request<AttendanceSheet>('PUT', `/api/courses/${id}/attendance`, { date, entries }),
  attendanceSummary: (id: number) => request<AttendanceSummaryRow[]>('GET', `/api/courses/${id}/attendance/summary`),
  myAttendance: (id: number) => request<MyAttendance>('GET', `/api/courses/${id}/my-attendance`),
  calendar: (from: Date, to: Date) =>
    request<CalendarItem[]>('GET', `/api/calendar?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`),
  createEvent: (courseId: number, e: { title: string; description: string; startsAt: string; kind: EventKind }) =>
    request<CalendarItem>('POST', `/api/courses/${courseId}/events`, e),
  deleteEvent: (id: number) => request<void>('DELETE', `/api/events/${id}`),
  todo: () => request<TodoItem[]>('GET', '/api/todo'),
  notifications: () => request<Notifications>('GET', '/api/notifications'),
  readAllNotifications: () => request<void>('POST', '/api/notifications/read-all'),
  readNotification: (id: number) => request<void>('POST', `/api/notifications/${id}/read`),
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
