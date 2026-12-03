import { useMemo, useState } from 'react'
import { LayoutGrid, List, Search, SearchX, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { catalog, useMockQuery, type MockCourse } from '../mocks'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { CourseCardExpanded } from '../components/CourseCard'
import FilterBar, { type FilterGroup, type FilterState } from '../components/FilterBar'
import { ContextHeader } from '../components/PageHeader'
import { Empty, ExampleTag } from '../components/ui'

const SORTS = ['Relevancia', 'Nuevos', 'Mejor valorados', 'Populares'] as const
type Sort = typeof SORTS[number]

const GROUPS: FilterGroup[] = [
  { id: 'category', label: 'Categoría', options: [...new Set(catalog.map(c => c.category))] },
  { id: 'level', label: 'Nivel', options: ['Básico', 'Intermedio', 'Avanzado'] },
  { id: 'duration', label: 'Duración', options: ['Hasta 5 h', '5 a 10 h', 'Más de 10 h'] },
  { id: 'price', label: 'Precio', options: ['Gratis', 'De pago'] },
  { id: 'language', label: 'Idioma', options: [...new Set(catalog.map(c => c.language))] },
  { id: 'rating', label: 'Valoración', options: ['4,5 o más', '4,0 o más'] },
]

function matches(c: MockCourse, f: FilterState, q: string): boolean {
  const has = (id: string) => (f[id] ?? []).length > 0
  if (q && !`${c.title} ${c.instructor} ${c.category}`.toLowerCase().includes(q.toLowerCase())) return false
  if (has('category') && !f.category!.includes(c.category)) return false
  if (has('level') && !f.level!.includes(c.level)) return false
  if (has('language') && !f.language!.includes(c.language)) return false
  if (has('price') && !f.price!.includes(c.price === 0 ? 'Gratis' : 'De pago')) return false
  if (has('duration') && !f.duration!.some(d => d === 'Hasta 5 h' ? c.hours <= 5 : d === '5 a 10 h' ? c.hours > 5 && c.hours <= 10 : c.hours > 10)) return false
  if (has('rating') && !f.rating!.some(r => c.rating >= (r.startsWith('4,5') ? 4.5 : 4.0))) return false
  return true
}

/** Explorar cursos. TODO: conectar con el catálogo real (hoy se muestran datos de ejemplo de mocks/catalog.ts). */
export default function Explore() {
  usePageTitle('Explorar cursos')
  const toast = useToast()
  const query = useMockQuery(catalog)
  const [filters, setFilters] = useState<FilterState>({})
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('Relevancia')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [favs, setFavs] = useState<Set<string>>(new Set())

  const results = useMemo(() => {
    const list = (query.data ?? []).filter(c => matches(c, filters, q))
    const by: Record<Sort, (a: MockCourse, b: MockCourse) => number> = {
      'Relevancia': () => 0, 'Nuevos': (a, b) => b.reviews - a.reviews === 0 ? 0 : a.reviews - b.reviews,
      'Mejor valorados': (a, b) => b.rating - a.rating, 'Populares': (a, b) => b.members - a.members,
    }
    return [...list].sort(by[sort])
  }, [query.data, filters, q, sort])

  const toggleFav = (slug: string) => setFavs(prev => { const n = new Set(prev); if (n.has(slug)) n.delete(slug); else n.add(slug); toast(n.has(slug) ? 'Añadido a favoritos' : 'Quitado de favoritos'); return n })

  return (
    <>
      <ContextHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Explorar' }]} icon="#" title="Explorar cursos"
        description={<>Descubre cursos y únete a su comunidad. <ExampleTag /></>}
        actions={<span className="faint" role="status">{query.status === 'ready' ? `${results.length} resultados` : 'Cargando…'}</span>} />

      <div className="row" role="search" style={{ gap: 8 }}>
        <label className="grow" style={{ position: 'relative', maxWidth: 420, minWidth: 220 }}>
          <span className="sr-only">Buscar cursos</span>
          <Search size={15} aria-hidden="true" style={{ position: 'absolute', left: 10, top: 10, color: 'var(--faint)' }} />
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por título, instructor o categoría" style={{ paddingLeft: 32 }} />
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>Ordenar
          <select value={sort} onChange={e => setSort(e.target.value as Sort)} style={{ width: 'auto' }}>{SORTS.map(s => <option key={s}>{s}</option>)}</select>
        </label>
        <span className="viewtoggle" role="group" aria-label="Vista">
          <button aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Vista de cuadrícula"><LayoutGrid size={15} aria-hidden="true" /></button>
          <button aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="Vista de lista"><List size={15} aria-hidden="true" /></button>
        </span>
      </div>

      <FilterBar groups={GROUPS} value={filters} onChange={setFilters} />

      {query.status === 'loading' && <div className="grid" aria-busy="true" aria-label="Cargando cursos">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skel-card" style={{ height: 290 }} />)}</div>}
      {query.status === 'error' && (
        <div className="empty" role="alert"><span className="empty-ico" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}><TriangleAlert size={22} /></span><strong>No se han podido cargar los cursos</strong><span>Comprueba tu conexión e inténtalo de nuevo.</span><button className="primary" onClick={query.retry}>Reintentar</button></div>
      )}
      {query.status === 'ready' && results.length === 0 && (
        <Empty icon={<SearchX size={22} />}><strong>Ningún curso coincide con tu búsqueda</strong><span>Prueba con menos filtros o con estas ideas:</span>
          <span className="row" style={{ justifyContent: 'center' }}>{['Matemáticas', 'Programación', 'Idiomas'].map(s => <button key={s} className="small" onClick={() => { setFilters({}); setQ(s === 'Programación' ? 'programación' : s) }}>{s}</button>)}</span>
          <button className="ghost small" onClick={() => { setFilters({}); setQ('') }}>Limpiar búsqueda y filtros</button></Empty>
      )}
      {query.status === 'ready' && results.length > 0 && <h2 className="sr-only">Resultados</h2>}
      {query.status === 'ready' && results.length > 0 && (view === 'grid'
        ? <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>{results.map(c => <CourseCardExpanded key={c.slug} course={c} favorite={favs.has(c.slug)} onFavorite={() => toggleFav(c.slug)} />)}</div>
        : (
          <div className="card flush">
            {results.map(c => (
              <div key={c.slug} className="row-dense" style={{ minHeight: 56 }}>
                <span className="course-av lg" style={{ background: c.color }} aria-hidden="true">{c.title[0]}</span>
                <div className="grow" style={{ minWidth: 0 }}><Link to={`/explore/${c.slug}`} style={{ fontWeight: 700 }}>{c.title}</Link><div className="faint" style={{ fontSize: 12.5 }}>{c.instructor} · {c.category} · {c.level} · {c.duration}</div></div>
                <span className="rating">{c.rating.toFixed(1)}</span><span className="price">{c.price === 0 ? 'Gratis' : `${c.price} €`}</span>
              </div>
            ))}
          </div>
        ))}
    </>
  )
}
