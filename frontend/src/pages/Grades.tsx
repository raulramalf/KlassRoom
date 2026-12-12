import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CircleCheck, ClipboardCheck, Download, GraduationCap, TriangleAlert, Users } from 'lucide-react'
import { api, type Course, type Gradebook, type MyGradeItem, type MyGrades } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { BarChart, HBars, LineChart } from '../components/charts'
import { Panel, StatCard } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { ProgressBar } from '../components/ProgressRing'
import { Empty, Spinner } from '../components/ui'

const short = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
const pct = (g: number, max: number) => (max > 0 ? Math.round((g / max) * 100) : 0)

type Entry = { course: Course; item: MyGradeItem }

function StudentGrades() {
  const [data, setData] = useState<{ course: Course; g: MyGrades }[] | null>(null)
  useEffect(() => {
    api.courses().then(cs => Promise.all(cs.map(c => api.myGrades(c.id).then(g => ({ course: c, g })).catch(() => null)))).then(r => setData(r.filter(Boolean) as { course: Course; g: MyGrades }[])).catch(() => setData([]))
  }, [])
  const stats = useMemo(() => {
    const entries: Entry[] = (data ?? []).flatMap(d => d.g.items.map(item => ({ course: d.course, item })))
    const graded = entries.filter(e => e.item.status === 'GRADED' && e.item.grade != null)
    const avgs = (data ?? []).map(d => d.g.averagePercent).filter((v): v is number => v != null)
    return {
      overall: avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null,
      graded, missing: entries.filter(e => e.item.status === 'MISSING'), waiting: entries.filter(e => e.item.status === 'SUBMITTED'),
      history: [...graded].sort((a, b) => a.item.dueDate.localeCompare(b.item.dueDate)),
    }
  }, [data])
  if (!data) return <Spinner />
  if (data.length === 0) return <Empty icon={<GraduationCap size={22} />}><strong>Aún no hay calificaciones</strong><span>Cuando tus profesores califiquen, las verás aquí.</span></Empty>
  const recent = [...stats.history].reverse().slice(0, 6)
  return (
    <>
      <div className="statcards">
        <StatCard icon={GraduationCap} label="Promedio general" value={stats.overall === null ? '—' : `${stats.overall}%`} hint="Media de todas tus clases" tone="brand" />
        <StatCard icon={CircleCheck} label="Tareas calificadas" value={stats.graded.length} tone="ok" />
        <StatCard icon={ClipboardCheck} label="Esperando nota" value={stats.waiting.length} hint="Entregadas, sin calificar" tone="info" />
        <StatCard icon={TriangleAlert} label="Sin entregar" value={stats.missing.length} hint={stats.missing.length ? 'Entrega fuera de plazo' : 'Todo entregado'} tone={stats.missing.length ? 'danger' : 'ok'} />
      </div>
      <div className="dash-grid">
        <div className="span-7"><Panel title="Evolución de tus notas"><LineChart label="Notas en porcentaje a lo largo del tiempo" points={stats.history.slice(-10).map(e => ({ x: short.format(new Date(e.item.dueDate)), y: pct(e.item.grade!, e.item.maxPoints) }))} /></Panel></div>
        <div className="span-5"><Panel title="Media por clase"><HBars label="Nota media por clase" data={data.map(d => ({ label: d.course.title, value: d.g.averagePercent, color: d.course.color }))} /></Panel></div>
        <div className="span-7"><Panel title="Calificaciones recientes" flush>
          {recent.length === 0 ? <Empty>Aún no hay tareas calificadas.</Empty> : recent.map(e => (
            <Link key={`${e.course.id}-${e.item.assignmentId}`} className="row-item" to={`/courses/${e.course.id}/grades`}>
              <span className="dot-lg" style={{ background: e.course.color }} aria-hidden="true" />
              <div className="grow"><span className="t">{e.item.title}</span><small>{e.course.title} · {fmtDate(e.item.dueDate)}{e.item.feedback ? ` · «${e.item.feedback}»` : ''}</small></div>
              <strong className="num">{e.item.grade}/{e.item.maxPoints}</strong><span className="badge ok">{pct(e.item.grade!, e.item.maxPoints)}%</span>
            </Link>
          ))}
        </Panel></div>
        <div className="span-5"><Panel title="Tareas sin entregar" flush>
          {stats.missing.length === 0 ? <Empty icon={<CircleCheck size={20} />}>No tienes tareas sin entregar.</Empty> : stats.missing.map(e => (
            <Link key={`${e.course.id}-${e.item.assignmentId}`} className="row-item" to={`/courses/${e.course.id}/assignments?tarea=${e.item.assignmentId}`}>
              <span className="dot-lg" style={{ background: e.course.color }} aria-hidden="true" />
              <div className="grow"><span className="t">{e.item.title}</span><small>{e.course.title} · venció {fmtDate(e.item.dueDate)}</small></div><span className="badge danger">Sin entregar</span>
            </Link>
          ))}
        </Panel></div>
      </div>
      <Panel title="Detalle por clase" flush>
        <div className="dt-wrap"><table className="dt"><caption className="sr-only">Nota media por clase</caption>
          <thead><tr><th scope="col">Clase</th><th scope="col">Progreso</th><th scope="col" className="num">Media</th><th scope="col" className="num">Calificadas</th><th scope="col"><span className="sr-only">Ver</span></th></tr></thead>
          <tbody>{data.map(d => (
            <tr key={d.course.id}>
              <td><span className="class-chip"><span className="cdot" style={{ background: d.course.color }} aria-hidden="true" />{d.course.title}</span></td>
              <td style={{ minWidth: 160 }}>{d.g.averagePercent === null ? <span className="muted">Sin notas</span> : <ProgressBar value={d.g.averagePercent} label={`Media de ${d.course.title}`} />}</td>
              <td className="num"><strong>{d.g.averagePercent === null ? '—' : `${d.g.averagePercent}%`}</strong></td>
              <td className="num">{d.g.items.filter(i => i.status === 'GRADED').length}/{d.g.items.length}</td>
              <td className="num"><Link className="btn small" to={`/courses/${d.course.id}/grades`}>Ver detalle</Link></td>
            </tr>))}</tbody></table></div>
      </Panel>
    </>
  )
}

function csv(cell: string | number | null) { const s = cell === null ? '' : String(cell); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }

function TeacherGrades() {
  const [params, setParams] = useSearchParams()
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [book, setBook] = useState<Gradebook | null>(null)
  useEffect(() => { api.courses().then(setCourses).catch(() => setCourses([])) }, [])
  const selected = courses?.find(c => c.id === Number(params.get('clase'))) ?? courses?.[0]
  useEffect(() => { setBook(null); if (selected) api.gradebook(selected.id).then(setBook).catch(() => setBook({ columns: [], rows: [], classAveragePercent: null })) }, [selected?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => {
    const cells = (book?.rows ?? []).flatMap(r => r.cells)
    const buckets = [['<50', 0, 49], ['50-59', 50, 59], ['60-69', 60, 69], ['70-79', 70, 79], ['80-89', 80, 89], ['90-100', 90, 100]] as const
    const tones = ['var(--danger-fill)', 'var(--warn-fill)', 'var(--info-fill)', 'var(--info-fill)', 'var(--ok-fill)', 'var(--ok-fill)']
    return {
      graded: cells.filter(c => c.status === 'GRADED').length, toGrade: cells.filter(c => c.status === 'SUBMITTED').length, missing: cells.filter(c => c.status === 'MISSING').length,
      dist: buckets.map(([label, lo, hi], i) => ({ label, tone: tones[i], value: (book?.rows ?? []).filter(r => r.averagePercent != null && r.averagePercent >= lo && r.averagePercent <= hi).length })),
    }
  }, [book])

  const exportCsv = () => {
    if (!book || !selected) return
    const head = ['Estudiante', 'Media (%)', ...book.columns.map(c => `${c.title} (/${c.maxPoints})`)]
    const lines = [head, ...book.rows.map(r => [r.studentName, r.averagePercent, ...book.columns.map(c => r.cells.find(x => x.assignmentId === c.assignmentId)?.grade ?? '')])]
    const blob = new Blob(['﻿' + lines.map(l => l.map(csv).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `calificaciones-${selected.title.replace(/[^\p{L}\d]+/gu, '-').toLowerCase()}.csv`; document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  if (!courses) return <Spinner />
  if (courses.length === 0) return <Empty icon={<GraduationCap size={22} />}><strong>Aún no tienes clases</strong><span>Crea una clase para empezar a calificar.</span></Empty>
  return (
    <>
      <div className="toolbar">
        <div className="pills" role="group" aria-label="Clase">
          {courses.map(c => <button key={c.id} className={`pill${selected?.id === c.id ? ' on' : ''}`} aria-pressed={selected?.id === c.id} onClick={() => setParams({ clase: String(c.id) })}><span className="cdot" style={{ background: c.color }} aria-hidden="true" />{c.title}</button>)}
        </div>
        <span className="grow" />
        <button onClick={exportCsv} disabled={!book || book.rows.length === 0}><Download size={15} aria-hidden="true" />Exportar CSV</button>
      </div>
      {!book ? <Spinner /> : (
        <>
          <div className="statcards">
            <StatCard icon={GraduationCap} label="Media de la clase" value={book.classAveragePercent === null ? '—' : `${book.classAveragePercent}%`} tone="brand" />
            <StatCard icon={Users} label="Alumnos" value={book.rows.length} tone="info" />
            <StatCard icon={CircleCheck} label="Entregas calificadas" value={stats.graded} tone="ok" />
            <StatCard icon={ClipboardCheck} label="Por calificar" value={stats.toGrade} hint={`${stats.missing} sin entregar`} tone={stats.toGrade ? 'warn' : 'ok'} to={selected ? `/courses/${selected.id}/assignments` : undefined} />
          </div>
          <div className="dash-grid">
            <div className="span-5"><Panel title="Distribución de notas medias"><BarChart label="Alumnos por tramo de nota media" data={stats.dist} /></Panel></div>
            <div className="span-7"><Panel title="Rendimiento por alumno" flush>
              {book.rows.length === 0 ? <Empty>No hay alumnos en esta clase.</Empty> : (
                <div className="dt-wrap"><table className="dt"><caption className="sr-only">Nota media de cada alumno</caption>
                  <thead><tr><th scope="col">Alumno</th><th scope="col">Media</th><th scope="col" className="num">Calificadas</th><th scope="col" className="num">Sin entregar</th></tr></thead>
                  <tbody>{[...book.rows].sort((a, b) => (b.averagePercent ?? -1) - (a.averagePercent ?? -1)).map(r => (
                    <tr key={r.studentId}>
                      <td>{r.studentName}</td>
                      <td style={{ minWidth: 150 }}>{r.averagePercent === null ? <span className="muted">Sin notas</span> : <span className="row nowrap" style={{ gap: 8 }}><span style={{ flex: 1 }}><ProgressBar value={r.averagePercent} label={`Media de ${r.studentName}`} /></span><strong>{r.averagePercent}%</strong></span>}</td>
                      <td className="num">{r.cells.filter(c => c.status === 'GRADED').length}</td>
                      <td className="num">{r.cells.filter(c => c.status === 'MISSING').length}</td>
                    </tr>))}</tbody></table></div>
              )}
            </Panel></div>
          </div>
          {selected && <p className="muted">Para calificar o dar comentarios, abre <Link to={`/courses/${selected.id}/grades`}>las calificaciones de {selected.title}</Link>.</p>}
        </>
      )}
    </>
  )
}

/** Calificaciones y analítica: la vista del alumno (notas, evolución, faltantes) o la del profesor (distribución, rendimiento, exportación). */
export default function GradesPage() {
  usePageTitle('Calificaciones')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Calificaciones' }]} title="Calificaciones"
        description={teacher ? 'Rendimiento de tus clases y notas de cada alumno.' : 'Tus notas, su evolución y lo que te falta por entregar.'} />
      {teacher ? <TeacherGrades /> : <StudentGrades />}
    </>
  )
}
