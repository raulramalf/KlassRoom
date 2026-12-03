import { useEffect, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { Check, CircleAlert, Download, FileText, Heart, Info, MessageSquare, Star } from 'lucide-react'
import { catalog, communityFeed, pinnedResources, reviews, starsDistribution } from '../mocks'
import { DOWNLOADS } from '../content/landing'
import { useRightPanel } from '../lib/rightPanel'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import Composer from '../components/Composer'
import CurriculumAccordion from '../components/CurriculumAccordion'
import MessageRow from '../components/MessageRow'
import { ContextHeader } from '../components/PageHeader'
import { Avatar, Empty, ExampleTag } from '../components/ui'

const TABS = [['resumen', 'Resumen'], ['temario', 'Temario'], ['comunidad', 'Comunidad'], ['resenas', 'Reseñas'], ['archivos', 'Archivos']] as const

const win = DOWNLOADS.find(d => d.os === 'win')

/** Detalle de un curso del catálogo. TODO: conectar con el detalle real del curso (hoy datos de ejemplo). */
export default function ExploreDetail() {
  const { slug, tab = 'resumen' } = useParams()
  const course = catalog.find(c => c.slug === slug)
  const panel = useRightPanel()
  const toast = useToast()
  const [fav, setFav] = useState(false)
  const [draft, setDraft] = useState('')
  const [feed, setFeed] = useState(communityFeed)
  usePageTitle(course?.title)

  const info = course && (
    <>
      <div className="stack" style={{ gap: 4 }}><span className="eyebrow">Instructor</span><div className="row"><Avatar name={course.instructor} size="lg" /><strong>{course.instructor}</strong></div></div>
      <dl className="meta-row" style={{ border: 0, padding: 0 }}>
        <div><dt>Nivel</dt><dd>{course.level}</dd></div><div><dt>Duración</dt><dd>{course.duration}</dd></div><div><dt>Idioma</dt><dd>{course.language}</dd></div>
      </dl>
      <div className="stack" style={{ gap: 6 }}><span className="eyebrow">En línea ahora · {course.online}</span><span className="stack-avatars" aria-hidden="true">{['Lucía Marín', 'Pablo Ruiz', 'Sara Gil', 'Iván Soto'].map(n => <Avatar key={n} name={n} size="sm" presence="online" />)}</span></div>
      <div className="stack" style={{ gap: 6 }}><span className="eyebrow">Recursos fijados</span>{pinnedResources.map(r => <span key={r.name} className="file-chip"><FileText size={14} aria-hidden="true" /><span className="nm">{r.name}</span><small>{r.size}</small></span>)}</div>
    </>
  )

  useEffect(() => { if (course && window.matchMedia('(min-width: 1281px)').matches) panel.open('Información del curso', info) /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [course?.slug])

  if (!course) return <Empty icon={<CircleAlert size={22} />}><strong>Este curso no existe</strong><Link to="/explore" className="btn">Volver a Explorar</Link></Empty>

  const enroll = () => toast('Vista de ejemplo: aquí se conectará con "unirse a un curso"') // TODO: conectar con inscripción
  const send = () => {
    if (!draft.trim()) return
    setFeed(f => [...f, { id: f.length + 1, author: 'Tú', time: 'ahora', text: draft.trim(), online: true, reactions: [] }])
    setDraft('')
  }

  return (
    <>
      <ContextHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Explorar', to: '/explore' }, { label: course.title }]}
        icon="#" title={course.title}
        eyebrow={<>{course.category} · {course.level} <ExampleTag /></>}
        description={<>{course.instructor} · <span className="rating" style={{ verticalAlign: 'middle' }}><Star size={14} aria-hidden="true" />{course.rating.toFixed(1)}</span> ({course.reviews} reseñas)</>}
        members={['Lucía Marín', 'Pablo Ruiz', 'Sara Gil', 'Iván Soto', 'Marta León'].map((n, i) => ({ name: n, online: i < 3 }))}
        membersLabel={`${course.members} miembros`}
        actions={<>
          <button onClick={() => { setFav(f => !f); toast(fav ? 'Quitado de favoritos' : 'Añadido a favoritos') }} aria-pressed={fav}><Heart size={15} aria-hidden="true" fill={fav ? 'currentColor' : 'none'} />Favorito</button>
          <button className="tip" data-tip="Información del curso" onClick={() => panel.isOpen ? panel.close() : panel.open('Información del curso', info)} aria-expanded={panel.isOpen} aria-label="Información del curso"><Info size={15} aria-hidden="true" /></button>
          <button className="primary" onClick={enroll}>{course.price === 0 ? 'Inscribirme gratis' : `Inscribirme · ${course.price} €`}</button>
        </>}
      />

      <nav className="tabs sticky" aria-label="Secciones del curso">
        {TABS.map(([key, label]) => <NavLink key={key} to={`/explore/${course.slug}/${key}`} className={`tab${tab === key ? ' active' : ''}`}>{label}</NavLink>)}
      </nav>

      {tab === 'resumen' && (
        <div className="stack" style={{ gap: 24, maxWidth: 860 }}>
          <section aria-labelledby="learn-h"><h2 id="learn-h" className="section-title">Qué aprenderás</h2><ul className="checks">{course.learn.map(l => <li key={l}><Check size={16} aria-hidden="true" />{l}</li>)}</ul></section>
          <section aria-labelledby="req-h"><h2 id="req-h" className="section-title">Requisitos</h2><ul style={{ margin: 0, paddingLeft: 20 }}>{course.requirements.map(r => <li key={r}>{r}</li>)}</ul></section>
          <section aria-labelledby="desc-h"><h2 id="desc-h" className="section-title">Descripción</h2><p>{course.description}</p></section>
          <div className="card tint row" style={{ justifyContent: 'space-between' }}>
            <span><strong>También en la app de escritorio.</strong> <span className="muted">Ventana propia, atajos y avisos nativos.</span></span>
            {win?.href ? <a className="btn" href={win.href}><Download size={15} aria-hidden="true" />Descargar</a> : <button disabled><Download size={15} aria-hidden="true" />Próximamente</button>}
          </div>
        </div>
      )}
      {tab === 'temario' && <div style={{ maxWidth: 860 }}><h2 className="sr-only">Temario del curso</h2><CurriculumAccordion modules={course.modules} /></div>}
      {tab === 'comunidad' && (
        <div className="card chat" style={{ maxWidth: 900 }}>
          <div className="chat-head"><MessageSquare size={16} aria-hidden="true" /># {course.slug}<span style={{ marginLeft: 'auto' }}><ExampleTag /></span></div>
          <div className="chat-log" role="log">
            {feed.map((m, i) => (
              <MessageRow key={m.id} author={m.author} time={m.time} online={m.online} grouped={i > 0 && feed[i - 1]!.author === m.author} highlight={'highlight' in m && !!m.highlight}
                reactions={m.reactions.length ? <div className="reacts">{m.reactions.map(r => <span key={r.e} className="react btn" style={{ cursor: 'default' }}>{r.e} {r.n}</span>)}</div> : undefined}>
                <div className="m-text">{m.text.split(/(@[\p{L} ]+?(?= porque|$))/u).map((p, j) => p.startsWith('@') ? <span key={j} className="mention">{p}</span> : p)}</div>
              </MessageRow>
            ))}
          </div>
          <Composer value={draft} onChange={setDraft} onSubmit={send} placeholder={`Escribe en #${course.slug}`} label="Mensaje a la comunidad" />
        </div>
      )}
      {tab === 'resenas' && (
        <div className="stack" style={{ gap: 20, maxWidth: 860 }}>
          <div className="card row" style={{ gap: 32, alignItems: 'flex-start' }}>
            <div><div style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 800, lineHeight: 1 }}>{course.rating.toFixed(1)}</div><span className="rating"><Star size={14} aria-hidden="true" />{course.reviews} reseñas</span></div>
            <div className="stack grow" style={{ minWidth: 220, gap: 6 }}>{starsDistribution.map(d => <div key={d.s} className="stars-dist"><span>{d.s}★</span><div className="pbar"><span style={{ width: `${d.p}%` }} /></div><span className="faint">{d.p}%</span></div>)}</div>
          </div>
          <div className="card flush">{reviews.map(r => <div key={r.author} className="feed-item" style={{ gridTemplateColumns: '36px 1fr' }}><Avatar name={r.author} size="lg" /><div><div className="who"><strong>{r.author}</strong><small>{r.time}</small></div><span className="rating" aria-label={`${r.stars} de 5 estrellas`}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span><p>{r.text}</p></div></div>)}</div>
        </div>
      )}
      {tab === 'archivos' && <div className="card flush" style={{ maxWidth: 860 }}>{pinnedResources.map(r => <div key={r.name} className="row-dense" style={{ minHeight: 48 }}><FileText size={16} aria-hidden="true" /><span className="grow">{r.name}</span><span className="faint">{r.size}</span></div>)}</div>}

      <div className="mobile-cta"><div className="grow"><strong>{course.title}</strong><div className="faint" style={{ fontSize: 12.5 }}>{course.price === 0 ? 'Gratis' : `${course.price} €`}</div></div><button className="primary" onClick={enroll}>Inscribirme</button></div>
    </>
  )
}
