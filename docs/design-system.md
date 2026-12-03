# Sistema de diseño — «Zafiro y champán» (workspace espacial)

Capa visual de KlassRoom (web y escritorio Tauri). Estructura de espacio de trabajo (barra de espacios, barra lateral con
canales, panel principal, panel contextual a la derecha) presentada como **hojas flotantes sobre un escenario**, con
paleta zafiro / oro champán, tipografía serif + sans y movimiento con profundidad.
**Solo es capa de diseño:** la lógica de negocio, la API y las rutas existentes no cambian.

## Qué significa «realidad aumentada» aquí

No hay WebXR, cámara ni sensores propios: es **profundidad simulada con CSS 3D**. Concretamente:

| Efecto | Dónde | Cómo se activa |
|---|---|---|
| Maqueta en perspectiva con capas a distinta profundidad (paralaje) | Hero de la landing | Puntero, giroscopio del móvil (donde el sistema lo entrega sin pedir permiso) y scroll (la maqueta se endereza) |
| Anclas con punto y pulso, retícula de esquina, haz de «escaneo» y suelo de rejilla | Hero de la landing | Una sola vez al cargar (pulsos: 3 repeticiones) |
| Tarjetas que se inclinan hacia el puntero y haz de luz que sigue al cursor | Tarjetas de curso, logros, estadísticas, tarjetas de la landing | Puntero (no en pantallas táctiles) |
| Las hojas de la interfaz «se ensamblan» en profundidad | Aplicación | **Solo la primera vez** que se carga la app |
| Entrada escalonada corta del contenido | Aplicación | Al cambiar de sección o de curso (no al cambiar de pestaña) |
| Anillos y barras que se dibujan; diálogos con perspectiva y muelle | Aplicación | Al aparecer |
| La barra lateral se desliza bajo la hoja principal; el panel derecho gana y cede espacio de forma continua | Aplicación | Ocultar/mostrar panel, abrir/cerrar panel derecho |
| Indicador activo del menú que viaja de un enlace a otro; curso nuevo que «cae» con un destello dorado | Barra lateral | Navegar / crear o unirse a un curso |
| Luz ambiental que deriva despacio | Escenario de la app, hero, acceso | Continuo (se detiene con «Reducir movimiento») |

### Principios de movimiento (por qué no se ve «pegado»)
1. **Coreografía, no ruido.** Solo se anima lo que cambia de verdad: entrada completa una vez; cambio de sección = entrada corta
   (3 niveles de retardo como máximo); cambio de pestaña = fundido de 160 ms. `Shell` marca `<main data-nav="boot|section|tab">`.
2. **Física.** Los cambios de tamaño y posición usan **muelles reales**: `--spring-soft` (casi sin rebote, 385 ms, layout) y
   `--spring-pop` (rebote visible, 400 ms, pulsaciones y apariciones). Son la solución exacta de un oscilador amortiguado
   muestreada en `linear()`, con `cubic-bezier` de reserva. Cada uno solo se ve bien con la duración con la que asienta.
3. **Continuidad.** Las columnas del grid (`grid-template-columns`) y los márgenes transicionan, así que nada salta: antes,
   ocultar la barra lateral o abrir el panel derecho eran un salto de un solo fotograma (medido: 354 → 94 px; 1076 → 706 px).
4. **Solo `transform` y `opacity`** en lo que se mueve mucho (la flotación del hero usaba `margin-top`, que fuerza layout).
5. **Sin repeticiones por inercia.** Se eliminaron los pulsos de presencia al navegar y los relanzamientos al cambiar de pestaña.

### Reducir movimiento
- Botón **«Reducir movimiento»** (icono de órbita) en la barra superior de la app y en la barra de la landing, y opción **Ajustes → Apariencia → Movimiento**.
- Por defecto sigue `prefers-reduced-motion` del sistema operativo. La elección se guarda (`klassroom.motion`).
- En modo reducido: sin animaciones ni transiciones, sin inclinación ni paralaje, sin luz ambiental; el contenido queda visible y estático.
- Los números nunca se animan (los anillos y barras se dibujan, pero el texto es siempre el valor real).
- También se desactivan los efectos con el tema de alto contraste y con colores forzados de Windows.
- Las animaciones continuas (luz ambiental, flotación de tarjetas del hero) quedan cubiertas por ese botón (WCAG 2.2.2).

Motor: `src/lib/motion.ts` (delegación de eventos y `requestAnimationFrame`: coste constante aunque haya muchas tarjetas).
Marcado en HTML, sin lógica en los componentes: `data-tilt="6"` (inclinación en grados máx.), `data-spot` (solo haz de luz) y `data-stage` (contenedor de capas con `--px/--py`).
CSS: `src/styles/motion.css` (aplicación) y `src/styles/landing.css` (landing).

## Estructura de la aplicación

| Zona | Medida | Notas |
|---|---|---|
| Escenario | pantalla completa | Fondo azul noche con luces zafiro/oro. Las demás zonas flotan encima con 10 px de separación. |
| `SpaceRail` | 64 px | Hoja de cristal con la marca «K» y acceso a la cuenta. Un solo espacio hasta que exista el concepto de organización. |
| `Sidebar` | 260 px (200–360, redimensionable) | Hoja redondeada. **Ocultar:** botón en su cabecera, botón de la barra superior o `Ctrl+\`; al ocultarse queda una pestaña en el borde para volver a mostrarla. **Añadir curso:** fila «Crear un curso / Unirse a un curso» al final de la lista, «+» de la sección y «+» del rail; abren el diálogo en el sitio (sin navegar a Inicio) y el curso nuevo aparece en la lista con animación. Secciones plegables *Mis cursos* y *Mensajes*; se contrae con `Ctrl+\`. Ancho y estado se guardan en `localStorage`. El separador es `role="separator"` y se mueve con ← → Inicio Fin. Elemento activo: píldora dorada. |
| Principal | flexible | Hoja clara (marfil) con `ContextHeader` (migas, icono, miembros, acciones). |
| `RightPanel` | 360 px | Hoja que entra en perspectiva mientras la columna se abre, y sale con animación (sigue montada ~300 ms, `aria-hidden`). Se cierra con `Esc`; devuelve el foco a quien lo abrió. En móvil ocupa casi toda la pantalla. |
| `Topbar` | 44 px | Sobre el escenario: atrás/adelante, buscador en píldora (`Ctrl/Cmd+K`), conexión, ayuda, movimiento, tema, notificaciones. |
| `BottomNav` | móvil | Dock flotante de cuatro iconos; la barra lateral pasa a cajón (≤ 820 px). |

Atajos: `Ctrl/Cmd+K` buscar · `Ctrl+[` / `Ctrl+]` atrás/adelante · `Ctrl+\` barra lateral · `g h`, `g e`… ir a · `?` ayuda.

## Tipografía

| Uso | Fuente | Notas |
|---|---|---|
| Títulos (h1), cifras grandes, marca, landing | **Fraunces** 500/600 (+ cursiva 600) | Serif con carácter; la cursiva dorada destaca la frase clave del hero. |
| Interfaz y texto | **Instrument Sans** 400–700 | Sans nítida a 14 px. |

Empaquetadas con `@fontsource` (funcionan sin conexión; solo subconjunto latino).

## Tokens (`frontend/src/styles/tokens.css`)

Fuente única. Tema claro (por defecto), oscuro, alto contraste (`data-theme`), densidad compacta (`data-density`) y movimiento (`data-motion`).

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--primary` | `#2B3A9E` zafiro | `#9DB0FF` | Acciones, enlaces, foco |
| `--accent` / `--on-accent` | `#E8B84B` / `#2B1D00` | `#F0C75E` / `#2B1D00` | Oro champán: elemento activo, contadores, CTA de la landing. Siempre relleno con texto oscuro. |
| `--bg` / `--panel` / `--surface` | `#FBFAF7` / `#F3F1EA` / `#FFFFFF` | `#0F1538` / `#141B45` | Hoja principal, zonas secundarias, tarjetas |
| `--stage` | azul noche `#0A0F2C` + luces | `#060924` + luces | Escenario |
| `--sidebar` / `--rail` | `#10173F` / `#0A0F2C` | `#0C1236` / `#060924` | Navegación |
| `--text` / `--muted` / `--faint` | `#10142B` / `#4A5070` / `#575D7A` | `#E9EBFB` / `#AEB5DD` / `#959DCB` | Jerarquía de texto |
| `--border-strong` | `#7E8197` | `#6A74B0` | Borde de controles (≥ 3:1) |
| `--ok` `--warn` `--danger` `--info` | `#166534` `#92400E` `#B91C1C` `#0369A1` | tonos claros | Texto de estado (con su relleno suave) |

Formas: hojas 18 px, tarjetas 14 px, controles 10 px, círculo solo para personas. Escala de 4 px. Iconos: Lucide.
Colores de curso/avatar (todos con texto blanco ≥ 4,5:1): `#2B3A9E #0F766E #6D28D9 #BE185D #B45309 #15803D #0E7490`.

### Reglas de color (accesibilidad AA)
- El oro nunca se usa como **texto** sobre fondo claro; el relleno oro lleva `#2B1D00` (≈ 9:1).
- Texto de estado sobre claro usa tonos profundos; los tonos vivos son relleno o punto.
- Borde de control `#7E8197` (3:1+); `#E4E0D5` solo para divisores y tarjetas decorativas.
- Los pares de color usados se han calculado uno a uno (75 pares, tres temas); ver «Verificación realizada».
- Las etiquetas de las anclas AR usan fondo sólido `#10173F` con texto `#D8DDFF` (no dependen de lo que haya detrás).

## Imágenes y archivos

| Función | Dónde | Detalles |
|---|---|---|
| **Portada de curso** | Ajustes del curso (formulario), banner de la página del curso, tarjetas de Inicio y Archivo | El profesor sube una imagen (PNG/JPG/GIF/WebP, ≤ 5 MB; se valida la firma del archivo, no solo la extensión). Sin imagen se usa un degradado con el color del curso. |
| **Pestaña «Archivos»** | Curso | Biblioteca del curso: el profesor sube **arrastrando, eligiendo o pegando una captura (Ctrl+V)**, con progreso real por archivo; todos buscan, filtran (Imágenes / Documentos / Otros), ordenan, ven en cuadrícula o lista, descargan; el profesor elimina. Los alumnos reciben un aviso al subirse algo. |
| **Visor de imágenes** | Biblioteca y adjuntos | Ampliación con ← → y descarga. |
| **Miniaturas en adjuntos** | Tablón, tareas y entregas | Las imágenes adjuntas se ven como miniaturas (antes solo había un chip con el nombre). |
| **Foto de perfil** | Ajustes → Perfil; avatares de toda la app (rail, chat, personas, tablón, mensajes, cabecera del curso) | Se recorta a un cuadrado de 256 px y se reduce **en el navegador** (pesa poco y se descartan los metadatos). La ven la propia persona, su profesorado o alumnado y sus compañeros de curso; para el resto «no existe». Sin foto, iniciales de color. |
| **Imágenes y archivos en el chat** | Chat del curso | Adjuntar con el clip, **pegar** una captura o **arrastrar** al chat; vista previa antes de enviar (máx. 4), mensajes solo con imagen, miniaturas ampliables en el visor y chips descargables para otros archivos. Llegan en tiempo real. |
| **Carpetas** | Pestaña «Archivos» | Hasta 3 niveles, ruta navegable (migas de pan; la URL lleva `?carpeta=`, así «atrás» y los enlaces funcionan), crear/renombrar/eliminar (solo vacías), **mover** con diálogo o **arrastrando** sobre una carpeta o una miga, y búsqueda en toda la biblioteca indicando dónde está cada archivo. |
| **Propuestas de alumnos** | Pestaña «Archivos» | Si el curso lo permite (casilla en Ajustes del curso), los alumnos proponen archivos: quedan *pendientes de aprobación*, solo los ven su autor y el profesor; el profesor los aprueba o rechaza desde «Pendientes de aprobar» y se avisa al alumno. |

Detalles de implementación: las imágenes están protegidas por sesión, así que un `<img src>` no basta (no puede enviar `Authorization`);
`lib/blob.ts` las descarga con el token y las muestra como URL local (`blob:`), con carga diferida (solo cuando entran en pantalla) y caché
que se libera al cerrar sesión. `components/files.tsx` concentra tipos de archivo, iconos con color por tipo (tokens de estado, AA) y
validación previa en el navegador (el servidor valida igualmente). Estilos en `styles/files.css`.

Fotos de perfil: `lib/avatars.tsx` mantiene un directorio `idUsuario → versión` (`GET /api/avatars`, se refresca al volver a la ventana y cada 5 min), de modo que `<Avatar userId=…>` pide la imagen **solo si existe** (sin 404 por cada persona sin foto) y la versión sirve de caché y para refrescar al cambiarla. La visibilidad se decide en el servidor: cada persona y quienes comparten curso con ella.

## Mapa de componentes

`frontend/src/components/`: `Shell`, `SpaceRail`, `Sidebar`, `Topbar`, `RightPanel`, `BottomNav`, `PageHeader`
(`Crumbs`, `ContextHeader`), `ui` (`Avatar` con `presence`, `Badge`, `ExampleTag`, botones, tabs…), `ProgressRing`
(`ProgressRing`, `ProgressBar`), `CourseCard` (`CourseCardCompact`, `CourseCardExpanded`), `FilterBar`,
`CurriculumAccordion`, `MessageRow`, `Composer`, `CommandPalette`, `Shortcuts`, `NotificationBell`.
Contexto del panel derecho: `lib/rightPanel.tsx` (`useRightPanel().open(título, nodo)`).
Movimiento: `lib/motion.ts` (`useMotion`, `setMotion`, `initSpatialFx`, `trackScrollDepth`).
Landing: `components/landing/*` y `pages/Landing.tsx`; textos en `content/landing.ts`.

## Pantallas

- **Landing** (`/`, sin sesión): navegación en píldora de cristal, hero espacial, datos del producto, qué es, tour con maquetas en
  perspectiva, web vs. escritorio, descarga con detección de sistema, atajos, cursos de ejemplo, conversación de ejemplo,
  precios, FAQ, llamada final y pie. SEO, Open Graph, JSON-LD y `robots.txt` en `index.html` y `public/`.
- **Acceso** (`/acceso`, `?modo=registro`): tras iniciar sesión vuelve a la ruta que se intentó abrir.
- **Inicio** (`/`, con sesión): continuar, novedades (abren el panel derecho), agenda, pendientes, mis cursos con progreso, bloques de ejemplo.
- **Explorar** (`/explore`) y **detalle** (`/explore/:slug/:tab?`): filtros, orden, rejilla/lista, estados vacío y error; pestañas Resumen, Temario, Comunidad, Reseñas y Archivos.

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
| `[URL_DESCARGA_WIN/MAC/LINUX]` | `content/landing.ts` → `DOWNLOADS[].href` | Vacío: el botón muestra «Próximamente». Tamaño y versión (`APP_VERSION`) «por confirmar». |
| `[PRECIOS]` | `content/landing.ts` → `PRICING` | Precios de ejemplo, no definidos. |
| `[RUTAS_ACTUALES]` | `content/landing.ts` → `ROUTES` | `/acceso` y `/acceso?modo=registro`. |
| Páginas legales | `components/landing/Footer.tsx` | Sin definir. |
| Espacios / academias | `components/SpaceRail.tsx` | Un solo espacio. |

## Verificación realizada

Sobre el servidor de desarrollo y la build de producción, con Chromium (Playwright). Las mediciones esperan a que terminen las
animaciones de entrada (≈ 1,5 s): medir a mitad de una animación da falsos resultados (opacidad y escala parciales).

| Comprobación | Resultado |
|---|---|
| Contrastes de la paleta (75 pares, tres temas) | Todos ≥ AA (4,5:1 texto, 3:1 controles) |
| axe-core (WCAG 2.x A/AA + buenas prácticas): landing, acceso y todas las pantallas en claro/oscuro/alto contraste | 0 incumplimientos |
| Lighthouse 12 sobre la landing (build de producción) — escritorio | Rendimiento 100 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100 |
| Lighthouse 12 sobre la landing — móvil (simulado) | Rendimiento 94 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100 |
| Reflujo a 320 px, zoom 200 %, espaciado de texto, foco visible, objetivos ≥ 24 px | Correcto |
| Pruebas funcionales de extremo a extremo (archivos, chat, mensajes, búsqueda, Google Meet, presencia, atajos) | 19/19 |
| Pruebas de diseño (landing, detección de SO, barra lateral, panel derecho y `Esc`, historial, Explorar, estados, móvil) | Correctas |
| Pruebas de movimiento (26): paralaje con puntero y giroscopio simulado, scroll, inclinación de tarjetas y retorno, entrada animada, botón de movimiento (landing, barra superior y Ajustes), persistencia, `prefers-reduced-motion`, cero animaciones activas en modo reducido | 26/26 |
| Pruebas de layout animado (19): ocultar/mostrar panel y abrir/cerrar panel derecho con 11–19 posiciones intermedias medidas fotograma a fotograma, indicador activo que viaja (17 posiciones) y se alinea al terminar, cambio de pestaña sin animaciones de entrada, crear curso desde el lateral sin salir de la página, curso nuevo con animación, «+» del rail para alumnos | 19/19 |

**Límites:** Lighthouse y axe solo detectan una parte de los problemas; **no se declara conformidad WCAG**.
No se ha probado con lectores de pantalla reales (NVDA, JAWS, VoiceOver), ni en Safari, Firefox o móviles reales; en particular
el giroscopio solo se ha probado con eventos simulados (en iOS Safari el sistema exige un permiso explícito que la app no solicita,
así que allí las capas siguen solo al puntero/scroll). La puntuación móvil de Lighthouse es simulada y varía entre ejecuciones.
`backdrop-filter` y los desenfoques tienen coste en equipos muy modestos: «Reducir movimiento» los deja de animar, pero el cristal
de la barra sigue. No se ha medido el consumo de batería ni de GPU en dispositivos reales.
