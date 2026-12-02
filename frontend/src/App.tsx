import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Shell from './components/Shell'
import { Spinner } from './components/ui'
import AuthPage from './pages/Auth'

// Cada pantalla se descarga solo cuando se visita: arranque más rápido.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const CoursePage = lazy(() => import('./pages/Course'))
const CalendarPage = lazy(() => import('./pages/Calendar'))
const TodoPage = lazy(() => import('./pages/Todo'))
const Archived = lazy(() => import('./pages/Archived'))
const Messages = lazy(() => import('./pages/Messages'))
const SettingsPage = lazy(() => import('./pages/Settings'))

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <AuthPage />
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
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
