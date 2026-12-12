import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, GraduationCap, History, Plus, Settings, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { api, type AdminAnalytics, type AdminStats, type AuditEntry } from '../../lib/api'
import { ACTION_LABEL } from '../../lib/admin'
import { useAuth } from '../../lib/auth'
import { timeAgo } from '../../lib/format'
import { usePageTitle } from '../../lib/title'
import { BarChart, HBars } from '../../components/charts'
import { Panel, StatCard } from '../../components/kit'
import { PageHeader } from '../../components/PageHeader'
import { Empty, ErrorText, Spinner } from '../../components/ui'

const shortDay = (iso: string) => { const [, m, d] = iso.split('-'); return `${Number(d)}/${Number(m)}` }

export default function AdminDashboard() {
  usePageTitle('Panel de administración')
  const { user } = useAuth()
  const nav = useNavigate()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [an, setAn] = useState<AdminAnalytics | null>(null)
  const [audit, setAudit] = useState<AuditEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const fail = (e: unknown) => setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos')
    api.admin.stats().then(setStats).catch(fail)
    api.admin.analytics().then(setAn).catch(fail)
    api.admin.audit(0, 8).then(p => setAudit(p.items)).catch(fail)
  }, [])

  if (!stats && !error) return <Spinner />
  const totalDay = (d: AdminAnalytics['activity'][number]) => d.posts + d.comments + d.submissions + d.messages
  const weekTotal = an ? an.activity.slice(-7).reduce((n, d) => n + totalDay(d), 0) : 0
  const gradedPct = an && an.submissions > 0 ? Math.round((an.graded / an.submissions) * 100) : null
  const topMax = an ? Math.max(1, ...an.topCourses.map(c => c.value)) : 1
  const roleMax = an ? Math.max(1, ...an.roles.map(r => r.value)) : 1

  return (
    <>
      <PageHeader crumbs={[{ label: 'Administración' }]} title="Panel de administración" eyebrow={`Hola, ${user?.name.split(' ')[0] ?? ''}`} description="Estado de la plataforma y de la comunidad educativa."
        actions={<div className="quick">
          <button className="primary" onClick={() => nav('/admin/users')}><Plus size={16} aria-hidden="true" />Crear usuario</button>
          <button onClick={() => nav('/admin/courses')}><BookOpen size={15} aria-hidden="true" />Ver clases</button>
          <button onClick={() => nav('/admin/settings')}><Settings size={15} aria-hidden="true" />Ajustes</button>
        </div>} />
      <ErrorText error={error} />
      {stats && (
        <div className="statcards">
          <StatCard icon={GraduationCap} label="Alumnos" value={stats.students} tone="brand" to="/admin/users" />
          <StatCard icon={Users} label="Profesores" value={stats.teachers} tone="info" to="/admin/users" />
          <StatCard icon={BookOpen} label="Clases" value={stats.courses - stats.archivedCourses} hint={stats.archivedCourses ? `${stats.archivedCourses} archivadas` : 'Ninguna archivada'} tone="ok" to="/admin/courses" />
          <StatCard icon={UserCheck} label="Usuarios activos" value={stats.activeLast7} hint={`${stats.activeLast30} en los últimos 30 días`} tone="warn" />
        </div>
      )}
      <div className="dash-grid">
        <div className="span-8"><Panel title="Actividad de la plataforma · últimos 14 días">
          {an ? <>
            <BarChart label="Publicaciones, comentarios, entregas y mensajes por día" data={an.activity.map(d => ({ label: shortDay(d.day), value: totalDay(d) }))} />
            <p className="chart-note">{weekTotal} {weekTotal === 1 ? 'acción' : 'acciones'} en los últimos 7 días: publicaciones, comentarios, entregas y mensajes de clase.</p>
          </> : <Spinner />}
        </Panel></div>
        <div className="span-4"><Panel title="Usuarios por rol">
          {an ? <>
            <HBars label="Usuarios por rol" unit="" max={roleMax} data={an.roles.map(r => ({ label: r.label, value: r.value, color: r.color }))} />
            {stats && stats.inactive > 0 && <p className="chart-note"><Link className="row-link" to="/admin/users">{stats.inactive} {stats.inactive === 1 ? 'cuenta desactivada' : 'cuentas desactivadas'}</Link></p>}
          </> : <Spinner />}
        </Panel></div>
        <div className="span-5"><Panel title="Analítica institucional">
          {an ? (
            <dl className="kv">
              <div><dt>Entregas recibidas</dt><dd>{an.submissions}</dd></div>
              <div><dt>Entregas calificadas</dt><dd>{an.graded}{gradedPct !== null && <small> ({gradedPct}%)</small>}</dd></div>
              <div><dt>Nota media de la plataforma</dt><dd>{an.averageGradePercent === null ? '—' : `${an.averageGradePercent}%`}</dd></div>
              <div><dt>Alumnos por clase (media)</dt><dd>{an.studentsPerCourse}</dd></div>
              <div><dt>Administradores</dt><dd>{stats?.admins ?? '—'}</dd></div>
            </dl>) : <Spinner />}
        </Panel></div>
        <div className="span-7"><Panel title="Clases con más alumnos" action={<Link to="/admin/courses" className="panel-link">Ver todas</Link>}>
          {an ? (an.topCourses.length === 0 ? <Empty icon={<BookOpen size={20} />}>Aún no hay clases con alumnos.</Empty>
            : <HBars label="Alumnos por clase" unit="" max={topMax} data={an.topCourses.map(c => ({ label: c.label, value: c.value, color: c.color }))} />) : <Spinner />}
        </Panel></div>
        <div className="span-12"><Panel title="Actividad administrativa reciente" action={<Link to="/admin/audit" className="panel-link">Ver registro</Link>} flush>
          {!audit ? <Spinner /> : audit.length === 0 ? <Empty icon={<History size={20} />}>Todavía no hay acciones registradas.</Empty> : (
            <ul className="activity">{audit.map(a => (
              <li key={a.id}><div className="activity-row">
                <span className="activity-ico" aria-hidden="true"><ShieldCheck size={14} /></span>
                <span className="activity-text"><span><strong>{a.actorName}</strong> · {ACTION_LABEL[a.action] ?? a.action}{a.targetLabel ? `: ${a.targetLabel}` : ''}</span><small>{a.detail ? `${a.detail} · ` : ''}{timeAgo(a.createdAt)}</small></span>
              </div></li>))}</ul>
          )}
        </Panel></div>
      </div>
    </>
  )
}
