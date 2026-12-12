# Sistema de diseño — plataforma educativa premium

Referencias funcionales: Microsoft Teams para centros educativos (barra lateral persistente, mensajes en tres columnas)
y Google Classroom (clases con tablón, trabajo de clase, personas y calificaciones). La identidad visual es propia.
Fuente única de estilos: `frontend/src/styles/` (`tokens.css` → `global.css` → `motion.css` → `files.css` → `kit.css` → `landing.css`).

## Principios

Profesional y consistente, jerarquía de información clara, navegación predecible, espaciado en escala de 4 px, radios
constantes, sombras discretas, movimiento sutil (150–250 ms) y accesibilidad como requisito. Sin plantillas genéricas de
panel, sin ilustraciones infantiles y sin degradados decorativos dentro de la aplicación (solo el escenario oscuro de la
landing y de la pantalla de acceso).

## Paleta y tokens (`styles/tokens.css`)

Se parte de la paleta de la especificación y se ajusta **solo lo necesario para cumplir contraste AA** (4,5:1 texto,
3:1 controles). Cada desviación está medida y comentada en la cabecera de `tokens.css`.

| Elemento | Especificación | En la app | Motivo del cambio |
|---|---|---|---|
| Primario / hover | `#4F46E5` / `#4338CA` | igual | — |
| Secundario / acento | `#2563EB` / `#06B6D4` | igual (el cian se usa como relleno con texto `#083344`; como texto, `#0E7490`) | El cian como texto da poco contraste |
| Fondo / tarjetas / texto / bordes | `#F8FAFC` / `#FFFFFF` / `#0F172A` / `#E2E8F0` | igual | — |
| Texto secundario | `#64748B` | `#5B6B82` | `#64748B` da 4,3:1 sobre superficies grises |
| Borde de controles | `#E2E8F0` | `#7C8CA3` (los `#E2E8F0` se mantienen en tarjetas y divisores) | Un borde de control claro da 1,2:1 (mínimo 3:1) |
| Éxito / aviso / error | `#16A34A` / `#F59E0B` / `#EF4444` | relleno igual; **texto** `#15803D` / `#B45309` / `#B91C1C` | Esos tonos como texto no llegan a 4,5:1 |
| Primario en oscuro | — | relleno `#818CF8` con texto `#0B1120` | Blanco sobre `#6366F1` da 4,47:1 |

Tema **claro** (por defecto), **oscuro** completo y **alto contraste**, más densidad cómoda o compacta (*Ajustes → Apariencia*).
Los tokens `--stage-*` son para las superficies oscuras de la landing y del acceso; `--side-*` para la barra lateral (clara).

## Tipografía

**Inter** (400/500/600/700, empaquetada con `@fontsource`). Títulos de página 28 px / 600; secciones 17–18 px / 600;
títulos de tarjeta 15–17 px / 500–600; texto 14–15 px; secundario 12–13 px; botones 13–14 px / 500. Iconos Lucide (contorno).

## Estructura de la aplicación (`components/Shell.tsx`)

- **Barra lateral** (264 px, plegable a 72 px con tooltips; `Ctrl+\`; recuerda su estado): marca, *Panel*, *Mis clases*
  (con la lista de clases desplegable y «Crear/Unirse a una clase»), *Calendario*; sección *Trabajo* (Tareas, Calificaciones,
  Anuncios); sección *Comunicación* (Mensajes, Recursos, Notificaciones); pie con *Ajustes* y el perfil. Indicador activo
  que viaja entre enlaces. En el rol **administrador** muestra solo Panel y la sección *Administración*.
- **Barra superior** (60 px): botón de la barra lateral, **migas de pan**, búsqueda global (`Ctrl/Cmd+K`), centro de ayuda,
  tema claro/oscuro, notificaciones (desplegable) y menú de perfil.
- **Contenido**: ancho máximo 1360 px, cabecera de página con título, descripción y acciones; tarjetas en rejilla de 12 columnas.
- **Móvil (≤ 820 px)**: la barra lateral pasa a cajón (se cierra con `Esc`, con el fondo o al navegar), navegación inferior
  (Panel, Clases, Mensajes, Menú; para administración, Panel, Usuarios, Clases, Menú) y paneles a pantalla completa.
  **Tablet**: barra plegable y rejillas que se adaptan. Nunca hay desplazamiento horizontal de la página (las tablas anchas
  hacen scroll dentro de su contenedor).

## Pantallas

| Ruta | Contenido |
|---|---|
| `/` | **Panel por rol.** Profesor: clases activas, alumnos, por calificar, próximas entregas; actividad reciente, entregas recientes, rendimiento por clase, anuncios, semana. Alumno: clases, pendientes, completadas, promedio; próximos vencimientos, notas recientes, clases y progreso, anuncios, actividad, semana. Administrador: ver abajo. |
| `/classes` | Tarjetas de clase compactas (color, materia, profesor, alumnos, actividad, progreso); activas/archivadas; crear o unirse. |
| `/courses/:id/:tab` | Clase con portada: Tablón, Trabajo de clase, Personas, Calificaciones, Asistencia, Archivos, Chat, Reunión, Ruta, En riesgo. |
| `/assignments` | Todas las tareas, por clase y con filtros. Alumno: Todas, Próximas, Asignadas, Entregadas, Sin entregar, Calificadas. Profesor: Todas, Próximas, Por calificar, Calificadas, Cerradas. |
| `/grades` | Alumno: promedio, evolución, por clase, recientes, pendientes. Profesor: distribución, tabla por alumno y **exportación CSV**. |
| `/calendar` | Vistas **mes, semana y día** (`?vista=&fecha=`), eventos y entregas, creación de eventos. |
| `/messages` | Tres columnas: conversaciones y chats de clase · conversación (búsqueda, separadores por día, «Visto») · contacto y clases en común. |
| `/announcements`, `/resources`, `/notifications` | Anuncios de todas las clases; biblioteca de recursos (recientes, por clase, carpetas); centro de notificaciones con categorías. |
| `/admin/*` | Usuarios, Clases, Actividad (auditoría) y Ajustes de la institución. |
| `/explore`, `/acceso`, `/` (sin sesión) | Catálogo (datos de ejemplo), acceso adaptado a los ajustes de la institución y landing. |

### Tareas

Formulario por secciones (Información, Puntuación, Entrega) con validación en línea: instrucciones con formato, adjuntos,
**rúbrica** opcional (hasta 10 criterios; los puntos de la tarea son la suma), y **entregas tardías** permitidas o no (el
servidor rechaza con 409 las entregas fuera de plazo si no se permiten). Al calificar con rúbrica se puntúa cada criterio y la
nota es la suma, validada en el servidor. El alumno ve el desglose de su nota y la confirmación de su entrega con fecha.

### Administración

Solo rol `ADMIN` (el servidor lo exige; el cliente además redirige). Tablas con **orden, filtros, búsqueda, paginación,
selección y acciones en lote y menú contextual por fila**; confirmación antes de desactivar o cambiar un rol. Panel con
alumnos, profesores, clases, usuarios activos (7 y 30 días), actividad de la plataforma (14 días), analítica institucional y
actividad administrativa reciente. Los ajustes de la institución **se aplican de verdad** en el registro (cerrarlo, restringir
profesores, limitar a un dominio de correo). Detalles de seguridad en el README.

## Componentes y patrones

`components/`: `Shell`, `Sidebar`, `Topbar`, `TopbarMenus`, `NotificationBell`, `BottomNav`, `PageHeader` (publica las migas
a la barra superior), `kit` (`StatCard`, `FilterPills`, `Panel`, `StatusBadge`, **`Field`**), `charts` (`BarChart`, `HBars`,
`LineChart`, `Donut`), `dt` (`SortTh`, `Pager`, **`RowMenu`** en portal), `dashboard`, `rich` (**`RichText`**, `RichEditor`),
`Tooltip`, `CommandPalette`, `Shortcuts`, `ui` (`Avatar`, `Modal`, `Spinner`, `Empty`…), `CourseCard`.
`lib/confirm.tsx` es el diálogo de confirmación (`useConfirm()`), que sustituye a `window.confirm` en **todas** las acciones destructivas.

- **Formularios**: `Field` da etiqueta, indicador de obligatorio, ayuda y error asociados por ARIA; validación en línea al enviar; botón con estado de carga.
- **Texto con formato** (instrucciones de tareas): Markdown ligero (`**negrita**`, `*cursiva*`, listas, enlaces http/https). Se convierte en elementos de React, **nunca en HTML**.
- **Estados**: esqueletos de carga, vacíos con icono y texto, errores en línea y avisos (toast) para éxito.
- **Tablas**: `<caption>` para lectores de pantalla, `aria-sort`, cabeceras de fila y de columna. Los textos `sr-only` dentro de contenedores con scroll exigen `position: relative` en el contenedor (si no, ensanchan la página).

## Movimiento (`styles/motion.css`, `lib/motion.ts`)

Transiciones de 150–250 ms con curvas suaves: entrada de página, hover de tarjetas, desplegables, modales y avisos, barras de
progreso y el indicador activo de la barra lateral. Sin parallax ni efectos de profundidad dentro de la aplicación.
*Ajustes → Apariencia → Movimiento → Reducido* (o `prefers-reduced-motion`) deja **cero animaciones en curso**; el alto contraste también las apaga.
La landing conserva su hero con profundidad (CSS 3D); no usa cámara ni WebXR.

## Imágenes y archivos

Portadas de clase (≤ 5 MB), biblioteca con carpetas (3 niveles), subida arrastrando/eligiendo/pegando, propuestas de alumnos
con aprobación, adjuntos con miniaturas y visor, foto de perfil (256 px recortada en el navegador) y archivos o imágenes en el
chat. Las imágenes están protegidas por sesión: `lib/blob.ts` las descarga con el token y las muestra como URL local con carga
diferida. El servidor valida el contenido por los primeros bytes (no solo la extensión) y rechaza SVG.

## Datos de ejemplo — qué es real y qué no

Es **ficticio** y lleva la etiqueta «Ejemplo» / «Datos de ejemplo» (y un comentario `TODO: conectar con …`):
Explorar y su detalle (`src/mocks/catalog.ts`), y en la landing los cursos destacados, la conversación y los precios
(`src/content/landing.ts`). Todo lo demás (paneles, clases, calendario, mensajes, calificaciones, administración) usa datos reales del backend.

## Marcadores por rellenar

| Marcador | Archivo | Estado |
|---|---|---|
| URLs de descarga | `content/landing.ts` → `DOWNLOADS[].href` | Vacío: el botón muestra «Próximamente». |
| Precios | `content/landing.ts` → `PRICING` | De ejemplo, sin definir. |
| Páginas legales | `components/landing/Footer.tsx` | Sin definir. |

## Verificación realizada y límites

Chromium (Playwright) sobre el servidor de desarrollo y la build de producción, con datos limpios. Detalle y resultados en
[`design-audit.md`](design-audit.md). **No** se ha probado con lectores de pantalla reales, ni en Safari, Firefox o móviles
reales; no se declara conformidad WCAG. Las mediciones de contraste y tamaño esperan a que terminen las animaciones de entrada.

**Lo que el documento de especificación pedía y no está hecho:** chats **grupales** y reacciones/adjuntos en mensajes
directos; selección de **alumnos concretos** al crear una tarea; edición de texto enriquecido tipo WYSIWYG (hay Markdown
ligero); recuperación de contraseña por la administración; borrado de usuarios (se desactivan); varias instituciones en una
misma instalación; compartir recursos con permisos por persona. El selector de «espacios» y el redimensionado de la barra
lateral de la versión anterior se eliminaron.
