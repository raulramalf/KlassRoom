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
const TodoPage = lazy(() => import('./pages/Todo'))
const Archived = lazy(() => import('./pages/Archived'))
const Messages = lazy(() => import('./pages/Messages'))
const SettingsPage = lazy(() => import('./pages/Settings'))

/** Tras iniciar sesión, vuelve a la página que se intentaba abrir (o al inicio). */
function AfterLogin() {
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from
  return <Navigate to={from ?? '/'} replace />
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
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="todo" element={<TodoPage />} />
          <Route path="archived" element={<Archived />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="courses/:id/:tab?" element={<CoursePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
