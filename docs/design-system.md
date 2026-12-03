# Sistema de diseño — «workspace de aprendizaje»

Capa visual de KlassRoom (web y escritorio Tauri). Estructura inspirada en espacios de trabajo tipo chat
(barra de espacios, barra lateral con canales, panel principal, panel contextual a la derecha), con paleta
verde azulado / coral. **Solo es capa de diseño:** la lógica de negocio, la API y las rutas existentes no cambian.

## Estructura de la aplicación

| Zona | Medida | Notas |
|---|---|---|
| `SpaceRail` | 64 px | Marca "K", espacio actual y acceso a la cuenta. Un solo espacio hasta que exista el concepto de organización. |
| `Sidebar` | 260 px (200–360, redimensionable) | Secciones plegables *Mis cursos* y *Mensajes*; se contrae con `Ctrl+\`. Ancho y estado se guardan en `localStorage`. El separador es `role="separator"` y se mueve con ← → Inicio Fin. |
| Principal | flexible | `ContextHeader` (migas, icono, miembros, acciones) y contenido. |
| `RightPanel` | 360 px | Detalle contextual (novedades, información del curso). Se cierra con `Esc`; devuelve el foco a quien lo abrió. En móvil ocupa toda la pantalla. |
| `Topbar` | 40 px | Atrás/adelante, buscador (`Ctrl/Cmd+K`), conexión, ayuda, tema, notificaciones. |
| `BottomNav` | móvil | Navegación inferior; la barra lateral pasa a cajón (≤ 820 px). |

Atajos: `Ctrl/Cmd+K` buscar · `Ctrl+[` / `Ctrl+]` atrás/adelante · `Ctrl+\` barra lateral · `g h`, `g e`… ir a · `?` ayuda.

## Tokens (`frontend/src/styles/tokens.css`)

Fuente única. Tema claro (por defecto), oscuro, alto contraste (`data-theme`) y densidad compacta (`data-density`).

| Token | Claro | Uso |
|---|---|---|
| `--primary` | `#0F766E` | Acciones, enlaces, foco |
| `--accent` / `--on-accent` | `#FB7185` / `#4C0519` | Coral solo como relleno con texto oscuro (contadores, racha, menciones) |
| `--rail` / `--sidebar` | `#071E1E` / `#0B2B2A` | Barra de espacios y barra lateral |
| `--bg` / `--panel` / `--border` | `#FFFFFF` / `#F6F8F8` / `#E3E8E8` | Lienzo, zonas secundarias, divisores |
| `--border-strong` | `#7C8D8D` | Borde de controles (3,5:1) |
| `--text` / `--muted` / `--faint` | `#0F1F1F` / `#516363` / `#5A6B6B` | Jerarquía de texto |
| `--ok` `--warn` `--danger` `--info` | `#15803D` `#B45309` `#B91C1C` `#0369A1` | Texto de estado (con su relleno suave) |

Formas: 8 px controles, 12 px tarjetas, 8 px avatares de espacio, círculo solo para personas. Escala de 4 px.
Tipografía: **Inter** (interfaz) y **Plus Jakarta Sans** (títulos), empaquetadas con `@fontsource` (funcionan sin conexión).
Iconos: Lucide.

### Desviaciones respecto al documento maestro (por accesibilidad AA)

| Documento maestro | Aquí | Motivo |
|---|---|---|
| Relleno `#0D9488` con texto blanco | `#0F766E` | 3,7:1 → 5,5:1. `#0D9488` queda para iconos y barras. |
| Foco `#2DD4BF` | `#0F766E` en fondos claros, `#2DD4BF` en oscuros | 1,9:1 sobre blanco. |
| Borde de control `#E3E8E8` | `#7C8D8D` | Un borde de control necesita 3:1. `#E3E8E8` solo para divisores y tarjetas. |
| Verde/ámbar/rojo/azul de estado como texto | Tonos más profundos | Los tonos originales no llegan a 4,5:1 sobre blanco. |
| Coral como texto o fondo con texto blanco | Relleno coral con texto `#4C0519`; suave `#FFE4E6` con `#9F1239` | Contraste. |

## Mapa de componentes

`frontend/src/components/`: `Shell`, `SpaceRail`, `Sidebar`, `Topbar`, `RightPanel`, `BottomNav`, `PageHeader`
(`Crumbs`, `ContextHeader`), `ui` (`Avatar` con `presence`, `Badge`, `ExampleTag`, botones, tabs…), `ProgressRing`
(`ProgressRing`, `ProgressBar`), `CourseCard` (`CourseCardCompact`, `CourseCardExpanded`), `FilterBar`,
`CurriculumAccordion`, `MessageRow`, `Composer`, `CommandPalette`, `Shortcuts`, `NotificationBell`.
Contexto del panel derecho: `lib/rightPanel.tsx` (`useRightPanel().open(título, nodo)`).
Landing: `components/landing/*` y `pages/Landing.tsx`; textos en `content/landing.ts`.

## Pantallas

- **Landing** (`/`, sin sesión): 14 secciones (navegación, héroe con maqueta, datos del producto, qué es, tour,
  web vs. escritorio, descarga con detección de sistema, atajos, cursos de ejemplo, conversación de ejemplo, precios,
  FAQ, llamada final, pie). SEO, Open Graph, JSON-LD y `robots.txt` en `index.html` y `public/`.
- **Acceso** (`/acceso`, `?modo=registro`): tras iniciar sesión vuelve a la ruta que se intentó abrir.
- **Inicio** (`/`, con sesión): continuar, novedades (abren el panel derecho), agenda, pendientes, mis cursos con
  progreso de la ruta, y bloques de ejemplo (grupos de estudio, logros, horas).
- **Explorar** (`/explore`) y **detalle** (`/explore/:slug/:tab?`): filtros, orden, rejilla/lista, estados vacío y
  error con reintento; pestañas Resumen, Temario, Comunidad, Reseñas y Archivos.

## Datos de ejemplo — qué es real y qué no

Todo lo siguiente es **ficticio** y lleva la etiqueta «Ejemplo» / «Datos de ejemplo» y un comentario `TODO: conectar con …`:

| Dónde | Origen | Falta para hacerlo real |
|---|---|---|
| Explorar y detalle (catálogo, reseñas, comunidad, archivos) | `src/mocks/catalog.ts` | API de catálogo público e inscripción |
| Inicio: grupos de estudio, logros, horas, racha | `src/mocks/home.ts` | Esas funcionalidades no existen aún en el backend |
| Landing: cursos destacados, conversación, precios | `src/mocks/catalog.ts`, `src/content/landing.ts` | Cursos destacados reales y planes definidos |

Para ocultar los bloques de ejemplo del Inicio: `PREVIEW_WIDGETS = false` en `src/mocks/index.ts`.
`?estado=error` en la URL de Explorar fuerza el estado de error para revisarlo.

## Marcadores por rellenar

| Marcador | Archivo | Estado |
|---|---|---|
| `[URL_DESCARGA_WIN/MAC/LINUX]` | `content/landing.ts` → `DOWNLOADS[].href` | Vacío: el botón muestra «Próximamente». El tamaño y la versión (`APP_VERSION`) están «por confirmar». |
| `[PRECIOS]` | `content/landing.ts` → `PRICING` | Precios de ejemplo, no definidos. |
| `[RUTAS_ACTUALES]` | `content/landing.ts` → `ROUTES` | `/acceso` y `/acceso?modo=registro`. |
| Páginas legales | `components/landing/Footer.tsx` | Sin definir. |
| Espacios / academias | `components/SpaceRail.tsx` | Un solo espacio. |

## Verificación realizada

Sobre la build de producción y el servidor de desarrollo, con Chromium (Playwright):

| Comprobación | Resultado |
|---|---|
| axe-core (WCAG 2.x A/AA + buenas prácticas) en landing, acceso y todas las pantallas en claro/oscuro/alto contraste | 0 incumplimientos |
| Lighthouse 12 sobre la landing (build de producción) — escritorio | Rendimiento 100 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100 |
| Lighthouse 12 sobre la landing — móvil (simulado) | Rendimiento 96 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100 |
| Reflujo a 320 px, zoom 200 %, espaciado de texto, foco visible, objetivos ≥ 24 px, colores forzados | Correcto |
| Pruebas funcionales de extremo a extremo (archivos, chat, mensajes, búsqueda, Google Meet, presencia, atajos) | 19/19 |
| Pruebas de diseño (secciones de la landing, detección de SO, redimensión/colapso/persistencia de la barra lateral, panel derecho y `Esc`, historial, filtros de Explorar, estados vacío/error, móvil) | Correctas |

**Límites:** Lighthouse y axe solo detectan una parte de los problemas; **no se declara conformidad WCAG**.
No se ha probado con lectores de pantalla reales (NVDA, JAWS, VoiceOver), ni en Safari, Firefox o móviles reales.
La puntuación de Lighthouse en móvil es simulada y varía entre ejecuciones.
