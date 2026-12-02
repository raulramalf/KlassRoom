import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Shell from './components/Shell'
import { Spinner } from './components/ui'
import AuthPage from './pages/Auth'
import Dashboard from './pages/Dashboard'
import CoursePage from './pages/Course'
import CalendarPage from './pages/Calendar'
import TodoPage from './pages/Todo'
import Archived from './pages/Archived'

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <AuthPage />
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="todo" element={<TodoPage />} />
        <Route path="archived" element={<Archived />} />
        <Route path="courses/:id/:tab?" element={<CoursePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
