import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Shell from './components/Shell'
import { Spinner } from './components/ui'
import AuthPage from './pages/Auth'
import Landing from './pages/Landing'

// Cada pantalla se descarga solo cuando se visita: arranque más rápido.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Explore = lazy(() => import('./pages/Explore'))
const ExploreDetail = lazy(() => import('./pages/ExploreDetail'))
const CoursePage = lazy(() => import('./pages/Course'))
const CalendarPage = lazy(() => import('./pages/Calendar'))
const ClassesPage = lazy(() => import('./pages/Classes'))
const NotificationsPage = lazy(() => import('./pages/Notifications'))
const HelpPage = lazy(() => import('./pages/Help'))
const AssignmentsPage = lazy(() => import('./pages/Assignments'))
const GradesPage = lazy(() => import('./pages/Grades'))
const AnnouncementsPage = lazy(() => import('./pages/Announcements'))
const ResourcesPage = lazy(() => import('./pages/Resources'))
const Messages = lazy(() => import('./pages/Messages'))
const SettingsPage = lazy(() => import('./pages/Settings'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminCourses = lazy(() => import('./pages/admin/AdminCourses'))
const AdminAudit = lazy(() => import('./pages/admin/AdminAudit'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))

/** Tras iniciar sesión, vuelve a la página que se intentaba abrir (o al inicio). */
function AfterLogin() {
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from
  return <Navigate to={from ?? '/'} replace />
}

/** Las rutas de administración solo existen para el rol ADMIN (el servidor las protege igualmente). */
function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user } = useAuth()
  return user?.role === 'ADMIN' ? children : <Navigate to="/" replace />
}

function RequireLogin() {
  const loc = useLocation()
  return <Navigate to="/acceso" replace state={{ from: loc.pathname + loc.search }} />
}

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/acceso" element={<AuthPage />} />
        <Route path="*" element={<RequireLogin />} />
      </Routes>
    )
  }
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/acceso" element={<AfterLogin />} />
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="explore" element={<Explore />} />
          <Route path="explore/:slug/:tab?" element={<ExploreDetail />} />
          <Route path="messages/:userId?" element={<Messages />} />
          <Route path="classes" element={<ClassesPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="todo" element={<Navigate to="/assignments" replace />} />
          <Route path="archived" element={<Navigate to="/classes?filtro=archivadas" replace />} />
          <Route path="assignments" element={<AssignmentsPage />} />
          <Route path="grades" element={<GradesPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="resources" element={<ResourcesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="ayuda" element={<HelpPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="admin" element={<Navigate to="/" replace />} />
          <Route path="admin/users" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route path="admin/courses" element={<RequireAdmin><AdminCourses /></RequireAdmin>} />
          <Route path="admin/audit" element={<RequireAdmin><AdminAudit /></RequireAdmin>} />
          <Route path="admin/settings" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="courses/:id/:tab?" element={<CoursePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
