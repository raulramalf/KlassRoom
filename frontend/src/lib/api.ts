export type Role = 'STUDENT' | 'TEACHER' | 'ADMIN'
export interface User { id: number; name: string; email: string; role: Role }
export interface AuthResponse { token: string; user: User }
export interface Course {
  id: number; title: string; description: string | null
  teacherName: string; joinCode: string | null; studentCount: number
  color: string; section: string | null; archived: boolean
  /** Cambia con cada portada nueva; null si el curso no tiene imagen. */
  coverVersion: number | null
  /** Si los alumnos pueden proponer archivos a la biblioteca (el profesor los aprueba). */
  studentUploads: boolean
}
export type StepStatus = 'MASTERED' | 'IN_PROGRESS' | 'UNLOCKED' | 'LOCKED'
export interface PathStep {
  id: number; title: string; description: string | null; position: number
  masteryThreshold: number; status: StepStatus; scorePercent: number | null; assignmentCount: number
}
export interface Submission {
  id: number; assignmentId: number; studentId: number; studentName: string
  content: string; submittedAt: string; grade: number | null
  feedback: string | null; gradedAt: string | null; attachments: Attachment[]
  /** Puntos por criterio, en el orden de la rúbrica; null si se calificó sin rúbrica. */
  rubricScores: number[] | null
}
export interface RubricCriterion { title: string; points: number }
export interface Assignment {
  id: number; title: string; description: string | null; dueDate: string; maxPoints: number
  competencyId: number | null; competencyTitle: string | null; locked: boolean
  submission: Submission | null; attachments: Attachment[]
  allowLate: boolean; rubric: RubricCriterion[]
}
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH'
export interface Risk {
  studentId: number; studentName: string; riskScore: number; level: RiskLevel
  avgGradePercent: number | null; overdueCount: number; missingCount: number
  daysSinceActivity: number; factors: string[]
}
export interface Reaction { emoji: string; userIds: number[] }
export interface ChatMessage {
  id: number; courseId: number; senderId: number; senderName: string; content: string; createdAt: string
  editedAt: string | null; deleted: boolean; replyTo: { id: number; senderName: string; preview: string } | null
  reactions: Reaction[]
  attachments: Attachment[]
}
export interface ChatEvent { type: 'CREATED' | 'UPDATED'; message: ChatMessage }
export interface Dm { id: number; senderId: number; recipientId: number; content: string; createdAt: string; readAt: string | null }
export interface Conversation { user: User; lastMessage: string | null; lastAt: string | null; unread: number }
export interface SearchResult { type: 'COURSE' | 'POST' | 'ASSIGNMENT' | 'PERSON'; title: string; subtitle: string; link: string; color: string }
export interface Meeting { url: string | null; provider: string; createUrl: string }
export interface CourseOverview {
  courseId: number; title: string; color: string; section: string | null; students: number
  averagePercent: number | null; attendancePercent: number | null; atRisk: number; toGrade: number
  pending: number; nextDue: string | null
}
export interface ImportResult { enrolled: string[]; alreadyIn: number; notFound: string[] }
export const REACTIONS = ['👍', '❤️', '😂', '🎉', '👀', '✅', '🙏', '😮']

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
// Navegador en dev: vacío (proxy de Vite). Vercel: URL del backend. App de escritorio sin URL: backend local.
export type PostType = 'ANNOUNCEMENT' | 'MATERIAL'
export interface Comment { id: number; authorId: number; authorName: string; content: string; createdAt: string }
export interface LibraryFile {
  id: number; name: string; size: number; contentType: string; uploaderId: number; uploaderName: string; createdAt: string
  /** null = raíz. */
  folderId: number | null
  /** false = propuesto por un alumno y pendiente de aprobar. */
  approved: boolean
}
export interface LibraryFolder { id: number; parentId: number | null; name: string }
export interface Attachment { id: number; name: string; size: number; contentType: string; uploaderId: number }
export interface Post {
  id: number; type: PostType; title: string | null; content: string; linkUrl: string | null
  authorId: number; authorName: string; createdAt: string; comments: Comment[]; attachments: Attachment[]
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
export interface DashSubmission { submissionId: number; assignmentId: number; assignmentTitle: string; courseId: number; courseTitle: string; courseColor: string; studentId: number; studentName: string; submittedAt: string; grade: number | null; maxPoints: number }
export interface DashGrade { assignmentId: number; title: string; courseId: number; courseTitle: string; courseColor: string; grade: number; maxPoints: number; feedback: string | null; gradedAt: string | null }
export interface DashPost { id: number; courseId: number; courseTitle: string; courseColor: string; authorId: number; authorName: string; type: PostType; title: string | null; content: string; createdAt: string }
export interface ActivityItem { kind: 'POST' | 'COMMENT' | 'SUBMISSION' | 'GRADE' | 'MESSAGE'; actorId: number | null; actorName: string; text: string; courseId: number; courseTitle: string; courseColor: string; at: string; link: string }
export interface Dashboard { stats: { students: number; upcoming: number; completed: number }; recentSubmissions: DashSubmission[]; recentGrades: DashGrade[]; announcements: DashPost[]; activity: ActivityItem[] }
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


// ---- Administración ----
export interface PageDto<T> { items: T[]; page: number; size: number; total: number; totalPages: number }
export interface AdminUser { id: number; name: string; email: string; role: Role; active: boolean; createdAt: string | null; lastSeenAt: string | null; courses: number }
export interface AdminCourse { id: number; title: string; section: string | null; color: string; teacherId: number; teacherName: string; students: number; archived: boolean; createdAt: string }
export interface AdminStats { students: number; teachers: number; admins: number; inactive: number; activeLast7: number; activeLast30: number; courses: number; archivedCourses: number }
export interface AdminAnalytics {
  activity: { day: string; posts: number; comments: number; submissions: number; messages: number }[]
  roles: { label: string; value: number; color: string }[]
  topCourses: { label: string; value: number; color: string }[]
  submissions: number; graded: number; averageGradePercent: number | null; studentsPerCourse: number
}
export interface AuditEntry { id: number; actorName: string; action: string; targetLabel: string | null; detail: string | null; createdAt: string }
export interface PlatformSettings { institutionName: string; allowRegistration: boolean; allowTeacherSignup: boolean; allowedEmailDomain: string | null }
export interface Institution { name: string; registrationOpen: boolean; teacherSignup: boolean; emailDomain: string | null }
export interface UserQuery { q?: string; role?: Role | ''; status?: 'active' | 'inactive' | ''; sort?: string; dir?: 'asc' | 'desc'; page?: number; size?: number }
const qs = (o: object) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== '' && v !== null) p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = tokenStore.get()
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      ...(body !== undefined && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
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
  createCourse: (c: { title: string; description: string; color: string; section: string; studentUploads?: boolean }) =>
    request<Course>('POST', '/api/courses', c),
  updateCourse: (id: number, c: { title: string; description: string; color: string; section: string; studentUploads?: boolean }) =>
    request<Course>('PUT', `/api/courses/${id}`, c),
  archiveCourse: (id: number, value: boolean) => request<Course>('POST', `/api/courses/${id}/archive?value=${value}`),
  leaveCourse: (id: number) => request<void>('DELETE', `/api/courses/${id}/membership`),
  removeStudent: (id: number, studentId: number) => request<void>('DELETE', `/api/courses/${id}/students/${studentId}`),
  people: (id: number) => request<People>('GET', `/api/courses/${id}/people`),
  stream: (id: number) => request<Post[]>('GET', `/api/courses/${id}/stream`),
  publish: (id: number, p: { type: PostType; title: string; content: string; linkUrl: string; attachmentIds?: number[] }) =>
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
  dashboard: () => request<Dashboard>('GET', '/api/dashboard'),
  institution: () => request<Institution>('GET', '/api/auth/institution'),
  admin: {
    stats: () => request<AdminStats>('GET', '/api/admin/stats'),
    analytics: () => request<AdminAnalytics>('GET', '/api/admin/analytics'),
    users: (q: UserQuery) => request<PageDto<AdminUser>>('GET', `/api/admin/users${qs(q)}`),
    createUser: (b: { name: string; email: string; password: string; role: Role }) => request<AdminUser>('POST', '/api/admin/users', b),
    setRole: (id: number, role: Role) => request<AdminUser>('PUT', `/api/admin/users/${id}/role`, { role }),
    setActive: (id: number, active: boolean) => request<AdminUser>('PUT', `/api/admin/users/${id}/status`, { active }),
    bulk: (ids: number[], action: 'ACTIVATE' | 'DEACTIVATE') => request<{ updated: number; skipped: number }>('POST', '/api/admin/users/bulk', { ids, action }),
    courses: (q: { q?: string; status?: 'active' | 'archived' | ''; sort?: string; dir?: 'asc' | 'desc'; page?: number; size?: number }) => request<PageDto<AdminCourse>>('GET', `/api/admin/courses${qs(q)}`),
    setArchived: (id: number, archived: boolean) => request<AdminCourse>('PUT', `/api/admin/courses/${id}/archived`, { archived }),
    audit: (page = 0, size = 20) => request<PageDto<AuditEntry>>('GET', `/api/admin/audit${qs({ page, size })}`),
    settings: () => request<PlatformSettings>('GET', '/api/admin/settings'),
    saveSettings: (b: PlatformSettings) => request<PlatformSettings>('PUT', '/api/admin/settings', b),
  },

  notifications: () => request<Notifications>('GET', '/api/notifications'),
  readAllNotifications: () => request<void>('POST', '/api/notifications/read-all'),
  readNotification: (id: number) => request<void>('POST', `/api/notifications/${id}/read`),
  joinCourse: (joinCode: string) => request<Course>('POST', '/api/courses/join', { joinCode }),
  path: (id: number) => request<PathStep[]>('GET', `/api/courses/${id}/path`),
  addCompetency: (id: number, title: string, description: string, masteryThreshold: number) =>
    request<PathStep>('POST', `/api/courses/${id}/competencies`, { title, description, masteryThreshold }),
  assignments: (id: number) => request<Assignment[]>('GET', `/api/courses/${id}/assignments`),
  createAssignment: (id: number, a: { title: string; description: string; dueDate: string; maxPoints: number; competencyId: number | null; attachmentIds?: number[]; allowLate?: boolean; rubric?: RubricCriterion[] }) =>
    request<Assignment>('POST', `/api/courses/${id}/assignments`, a),
  submit: (assignmentId: number, content: string, attachmentIds: number[] = []) =>
    request<Submission>('POST', `/api/assignments/${assignmentId}/submissions`, { content, attachmentIds }),
  submissions: (assignmentId: number) => request<Submission[]>('GET', `/api/assignments/${assignmentId}/submissions`),
  grade: (submissionId: number, grade: number | null, feedback: string, rubricScores?: number[]) =>
    request<Submission>('PUT', `/api/submissions/${submissionId}/grade`, { grade, feedback, rubricScores }),
  risk: (id: number) => request<Risk[]>('GET', `/api/courses/${id}/analytics/risk`),
  messages: (id: number) => request<ChatMessage[]>('GET', `/api/courses/${id}/messages`),
  editMessage: (id: number, content: string) => request<ChatMessage>('PUT', `/api/messages/${id}`, { content }),
  deleteMessage: (id: number) => request<ChatMessage>('DELETE', `/api/messages/${id}`),
  reactMessage: (id: number, emoji: string) => request<ChatMessage>('POST', `/api/messages/${id}/reactions`, { emoji }),
  online: (courseId: number) => request<number[]>('GET', `/api/courses/${courseId}/online`),
  upload: (courseId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<Attachment>('POST', `/api/courses/${courseId}/files`, form)
  },
  deleteFile: (id: number) => request<void>('DELETE', `/api/files/${id}`),
  library: (courseId: number) => request<LibraryFile[]>('GET', `/api/courses/${courseId}/library`),
  uploadCover: (courseId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<{ coverVersion: number }>('POST', `/api/courses/${courseId}/cover`, form)
  },
  removeCover: (courseId: number) => request<void>('DELETE', `/api/courses/${courseId}/cover`),
  libraryFolders: (courseId: number) => request<LibraryFolder[]>('GET', `/api/courses/${courseId}/library/folders`),
  createFolder: (courseId: number, name: string, parentId: number | null) => request<LibraryFolder>('POST', `/api/courses/${courseId}/library/folders`, { name, parentId }),
  renameFolder: (id: number, name: string) => request<LibraryFolder>('PUT', `/api/library/folders/${id}`, { name }),
  deleteFolder: (id: number) => request<void>('DELETE', `/api/library/folders/${id}`),
  moveFile: (id: number, folderId: number | null) => request<LibraryFile>('PUT', `/api/files/${id}/folder`, { folderId }),
  approveFile: (id: number) => request<LibraryFile>('POST', `/api/files/${id}/approve`),
  avatars: () => request<Record<number, number>>('GET', '/api/avatars'),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<{ avatarVersion: number }>('POST', '/api/me/avatar', form)
  },
  removeAvatar: () => request<void>('DELETE', '/api/me/avatar'),
  dmConversations: () => request<Conversation[]>('GET', '/api/dm/conversations'),
  dmUnread: () => request<{ count: number }>('GET', '/api/dm/unread'),
  dmThread: (userId: number) => request<Dm[]>('GET', `/api/dm/${userId}`),
  dmSend: (userId: number, content: string) => request<Dm>('POST', `/api/dm/${userId}`, { content }),
  search: (q: string) => request<SearchResult[]>('GET', `/api/search?q=${encodeURIComponent(q)}`),
  meeting: (courseId: number) => request<Meeting>('GET', `/api/courses/${courseId}/meeting`),
  setMeeting: (courseId: number, url: string) => request<Meeting>('PUT', `/api/courses/${courseId}/meeting`, { url }),
  clearMeeting: (courseId: number) => request<Meeting>('DELETE', `/api/courses/${courseId}/meeting`),
  announceMeeting: (courseId: number) => request<void>('POST', `/api/courses/${courseId}/meeting/announce`),
  overview: () => request<CourseOverview[]>('GET', '/api/overview'),
  updateProfile: (name: string) => request<AuthResponse>('PUT', '/api/me', { name }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<void>('PUT', '/api/me/password', { currentPassword, newPassword }),
  importStudents: (courseId: number, emails: string[]) =>
    request<ImportResult>('POST', `/api/courses/${courseId}/students/import`, { emails }),
}

/** Descarga un archivo con el token (un enlace normal no puede enviar la cabecera Authorization). */
export async function downloadFile(id: number, name: string): Promise<void> {
  const token = tokenStore.get()
  const res = await fetch(`${API_BASE}/api/files/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new ApiError(res.status, 'No se pudo descargar el archivo')
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

/**
 * Sube un archivo a la biblioteca del curso con progreso real (fetch no informa del envío; XMLHttpRequest sí).
 * Devuelve la ficha del archivo o lanza un error con el mensaje del servidor.
 */
export function uploadLibraryFile(courseId: number, file: File, onProgress: (fraction: number) => void, folderId: number | null = null): Promise<LibraryFile> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const token = tokenStore.get()
    xhr.open('POST', `${API_BASE}/api/courses/${courseId}/library${folderId != null ? `?folderId=${folderId}` : ''}`)
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total) }
    xhr.onerror = () => reject(new ApiError(0, 'Sin conexión con el servidor'))
    xhr.onload = () => {
      if (xhr.status === 401 && token) onUnauthorized()
      let body: unknown = null
      try { body = JSON.parse(xhr.responseText) } catch { /* sin cuerpo */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as LibraryFile)
      else reject(new ApiError(xhr.status, (body as { message?: string } | null)?.message ?? `Error ${xhr.status}`))
    }
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}
