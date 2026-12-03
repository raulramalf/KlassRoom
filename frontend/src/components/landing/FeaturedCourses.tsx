import { catalog } from '../../mocks'
import { CourseCardExpanded } from '../CourseCard'
import { ExampleTag } from '../ui'

/** Cursos destacados de ejemplo (mocks/catalog.ts). TODO: conectar con cursos reales destacados. */
export default function FeaturedCourses() {
  return (
    <section className="lsec tint-sec" aria-labelledby="fc-h">
      <div className="lwrap">
        <div className="lhead"><p className="leyebrow">Ejemplos</p><h2 id="fc-h" className="ltitle">Cursos con comunidad</h2><p className="lead"><ExampleTag /> Así se verán los cursos del catálogo.</p></div>
        <div className="carousel" role="list" aria-label="Cursos destacados de ejemplo">
          {catalog.slice(0, 6).map(c => <div role="listitem" key={c.slug} className="carousel-item"><CourseCardExpanded course={c} favorite={false} onFavorite={() => {}} /></div>)}
        </div>
      </div>
    </section>
  )
}
