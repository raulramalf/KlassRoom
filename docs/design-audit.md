# Auditoría y rediseño de la interfaz

> **Historial.** Las secciones «Objetivo» a «Segunda iteración» describen el diseño institucional anterior (ángulos rectos,
> IBM Plex, Blood Red). La **tercera iteración** fue un workspace verde azulado/coral y la **cuarta** (al final) lo sustituye por
> «Zafiro y champán» con movimiento espacial; el sistema vigente está en [`design-system.md`](design-system.md).

## Objetivo
Una interfaz moderna, profesional y seria: ángulos rectos, rejilla visible, jerarquía tipográfica clara y sin
ilustraciones ni adornos decorativos. Además, mejorar la estructura y la accesibilidad.

## Hallazgos de la auditoría inicial
Se midió con **axe-core** (reglas WCAG 2.0/2.1/2.2 A y AA + buenas prácticas) sobre 20 combinaciones de página y
tema (claro, oscuro y alto contraste; vistas de profesor y de alumno): **333 elementos con incumplimientos**.

| Regla | Elementos | Causa |
|---|---|---|
| Contraste de color insuficiente | 147 | Textos secundarios y etiquetas con colores demasiado claros (99 solo en el tema claro) |
| El nombre accesible no contiene el texto visible | 153 | `aria-label` distintos del texto o de los contadores que se veían |
| Contenido fuera de regiones (landmarks) y sin `main` | 18 | La pantalla de acceso no tenía estructura semántica |
| Orden de encabezados | 12 | Subtítulos `h3` justo después del `h1` |
| Hijos ARIA requeridos | 3 | Calendario con `role="grid"` sin filas ni celdas |

Problemas de diseño (no medibles con una herramienta):
- Esquinas redondeadas, píldoras y avatares circulares: aspecto genérico y poco serio.
- Banner con un círculo decorativo y logotipo dibujado a mano en SVG.
- Navegación en dos columnas (barra de iconos + panel) con etiquetas ocultas en la primera.
- Sin migas de pan: el usuario no sabía en qué nivel estaba.
- Inicio con tarjetas decorativas en lugar de datos comparables.

## Qué se cambió

**Sistema visual**
- Radio 0 en todos los elementos (botones, campos, tarjetas, etiquetas, avatares, diálogos).
- Bordes de 1 px, reglas gruesas de 3–8 px como jerarquía y color de curso como única marca visual por curso.
- Sin degradados, sombras ni ilustraciones. Los iconos son de la biblioteca Lucide con terminaciones rectas.
- Tipografía IBM Plex: **Serif** para títulos, **Sans** para la interfaz y **Mono** para códigos, cifras y sobretítulos.
- Marca tipográfica: una "K" en un cuadrado (texto en la fuente, no un dibujo vectorial).
- Paleta de marca: Blood Red `#8C1C13`, Blushed Brick `#BF4342`, Sand Dune `#E7D7C1` (como base del lienzo).

**Estructura**
- Una sola barra lateral con etiquetas de texto, agrupada en *Espacio de trabajo*, *Mis cursos* y *Cuenta*.
- Cabecera de página uniforme (regla superior, migas, sobretítulo, título y acciones).
- Cabecera de curso con ficha de datos (profesor, alumnos, grupo) y pestañas cuadradas.
- Inicio con indicadores en rejilla y una **tabla** de cursos (en vez de tarjetas).
- Calendario como tabla semántica; acceso con estructura de `main` y secciones.

**Accesibilidad**
- Contrastes calculados y validados para los tres temas (ver tabla siguiente).
- Nombres accesibles coherentes con el texto visible; contadores con texto para lectores de pantalla.
- Encabezados en orden, tablas con `caption` y `scope`, migas de pan, enlace "Saltar al contenido".
- Foco visible de 3 px en todos los controles (también en campos de fecha), diálogos que atrapan el foco.
- Reflujo hasta 320 px, zoom al 200 %, espaciado de texto ampliado y modo de **colores forzados de Windows**.
- Temas claro, oscuro y **alto contraste**, densidad compacta, y respeto de `prefers-color-scheme`,
  `prefers-contrast` y `prefers-reduced-motion`.

## Resultados
| Comprobación | Antes | Después |
|---|---|---|
| Incumplimientos de axe-core (20 combinaciones de página y tema) | 333 | **0** |
| Contraste de texto (AA, 4,5:1) y de controles (3:1) en los tres temas | fallos en 99+25+23 elementos | cumple en todos los pares medidos |
| Reflujo a 320 px sin desplazamiento horizontal (10 páginas) | no medido | cumple |
| Foco visible al recorrer con Tab (5 páginas) | un campo sin indicador | cumple |
| Objetivos táctiles ≥ 24×24 px (10 páginas) | no medido | cumple |
| Pruebas funcionales de extremo a extremo (archivos, chat, mensajes, búsqueda…) | 17 correctas | 17 correctas |

Contrastes principales (tema claro): texto `#1A1210` sobre `#F6F1E8` 16,4:1 · secundario `#54463F` 8,0:1 ·
terciario `#6B5D55` 5,6:1 · blanco sobre Blood Red 9,2:1. En oscuro: texto 16,6:1 · terciario 7,9:1 · blanco
sobre el primario `#C94B49` 4,6:1.

## Límites (qué NO se ha hecho)
- axe-core detecta solo una parte de los problemas posibles (según los estudios, entre un tercio y algo más de la
  mitad). **No se declara conformidad con WCAG.**
- No se ha probado con lectores de pantalla reales (NVDA, JAWS, VoiceOver) ni con usuarios con discapacidad.
- No hay pruebas en Safari, Firefox ni móviles reales: se usó Chromium.
- Las fuentes IBM Plex se empaquetan con la aplicación (funcionan sin conexión).
- El indicador de riesgo y los colores de estado dependen del texto y del color; no hay iconografía adicional.

## Segunda iteración
Tras la primera entrega se reforzó la estructura para parecerse más a un software de gestión profesional:

- **Marco oscuro continuo** (barra superior + barra lateral) sobre un lienzo de arena, con la marca "K" y el color
  Sand Dune como marcador de la sección activa; bloque de usuario al pie de la barra lateral.
- **Inicio con datos reales**: indicadores, **resumen por curso** con barras de nota media y asistencia (la cifra
  siempre acompaña al color), alumnos en riesgo, entregas por calificar y agenda de los próximos 7 días.
- **Cabecera de curso compacta** y **pestañas fijas** al desplazarse (menos altura perdida en cada sección).
- **Trabajo de clase en lista + detalle**: lista de tareas con su estado a la izquierda y el detalle (enunciado,
  archivos, entrega o corrección) a la derecha, en vez de una pila de tarjetas.
- **Reuniones con Google Meet** (guiadas en tres pasos) en lugar de una sala integrada.
- Presencia "en línea" y avisos de mensajes privados mientras la aplicación esté abierta (conexión de sesión).

Se repitieron las mediciones sobre esta versión: axe-core **0 incumplimientos** en las 20 combinaciones, reflujo a
320 px, zoom al 200 %, foco visible, tamaño de objetivos y espaciado de texto, todos correctos. Los límites de arriba
siguen vigentes.

## Tercera iteración — workspace de aprendizaje
Se sustituyó el aspecto institucional por el del documento maestro de diseño: barra de espacios, barra lateral
redimensionable con secciones plegables, cabecera de contexto, panel derecho contextual, barra superior con historial y
buscador, paleta verde azulado/coral, Inter y Plus Jakarta Sans, radios de 8/12 px y temas claro, oscuro y alto contraste.
Se añadieron la **landing** pública (14 secciones, descarga por sistema operativo, SEO), **Explorar** y **detalle de
curso** con datos de ejemplo aislados en `src/mocks/`, y se rehizo el Inicio.

| Comprobación | Resultado |
|---|---|
| axe-core en landing, acceso y todas las pantallas (claro, oscuro, alto contraste) | 0 incumplimientos |
| Lighthouse 12, landing, build de producción — escritorio | Rend. 100 · Accesib. 100 · Buenas prácticas 100 · SEO 100 |
| Lighthouse 12, landing — móvil simulado | Rend. 96 · Accesib. 100 · Buenas prácticas 100 · SEO 100 |
| Reflujo 320 px, zoom 200 %, espaciado de texto, foco visible, objetivos ≥ 24 px, colores forzados | Correcto |
| Pruebas funcionales de extremo a extremo | 19/19 |

Problemas hallados y corregidos durante la iteración: `aria-label` que no contenía el texto visible (marca de la
landing), saltos de nivel de encabezado en Explorar y Temario, `<dd>` sin `<dl>` en reseñas, texto blanco sobre el
verde de «activo con novedades» (2,5:1), y desbordamiento horizontal a 360 px en la banda de descarga.

Las desviaciones de color respecto al documento maestro (para llegar a AA) están en
[`design-system.md`](design-system.md). Los límites anteriores siguen vigentes: no se declara conformidad WCAG, no hay
pruebas con lectores de pantalla reales ni en Safari/Firefox, y la puntuación móvil de Lighthouse es simulada.

## Cuarta iteración — «Zafiro y champán» y movimiento espacial
Cambios: **tipografía** (Fraunces para títulos, Instrument Sans para la interfaz, en lugar de Plus Jakarta Sans e Inter),
**paleta** (zafiro `#2B3A9E`, oro champán `#E8B84B`, marfil, azul noche), **estructura** (hojas flotantes con esquinas de
18 px sobre un escenario; barra superior sobre el escenario; dock flotante en móvil) y **movimiento** (maqueta del hero en
perspectiva con paralaje por puntero, giroscopio y scroll; anclas tipo AR; inclinación de tarjetas con haz de luz; hojas que
se ensamblan al entrar; anillos y barras que se dibujan; luz ambiental). Es profundidad simulada con CSS 3D, no WebXR.

Accesibilidad del movimiento: botón «Reducir movimiento» en la barra superior y en la landing, opción en Ajustes, respeto de
`prefers-reduced-motion`, y desactivación con alto contraste y colores forzados. En modo reducido hay **cero** animaciones activas.

| Comprobación | Resultado |
|---|---|
| Contrastes de los pares de color de los tres temas | Todos cumplen AA |
| axe-core en landing, acceso y todas las pantallas (claro, oscuro, alto contraste) | 0 incumplimientos |
| Lighthouse 12, landing, build de producción — escritorio | Rend. 100 · Accesib. 100 · Buenas prácticas 100 · SEO 100 |
| Lighthouse 12, landing — móvil simulado | Rend. 94 · Accesib. 100 · Buenas prácticas 100 · SEO 100 |
| Reflujo 320 px, zoom 200 %, espaciado de texto, foco visible, objetivos ≥ 24 px | Correcto |
| Pruebas funcionales (19), de diseño y de movimiento | Correctas |

Problemas hallados y corregidos: botones-enlace (`a.btn.primary`) con texto negro sobre fondo negro en el tema de alto
contraste (error previo, descubierto al revisar capturas); franja clara sobre el hero por colapso de márgenes de la barra
flotante; etiquetas de las anclas AR tapando contenido de la maqueta; el giroscopio no se escuchaba en Chromium porque expone
`requestPermission` (ahora se escucha siempre en punteros táctiles).
Lección de medición: axe y las comprobaciones de tamaño daban falsos positivos si se medían **durante** una animación de
entrada (opacidad y escala parciales); ahora las mediciones esperan a que termine.

Límites: los de siempre (no se declara conformidad WCAG; sin lectores de pantalla reales ni Safari/Firefox/móviles reales) y,
además, el giroscopio solo se ha probado con eventos simulados y no se ha medido el coste de GPU/batería en equipos reales.

## Quinta iteración — plataforma premium (inspirada en Teams y Classroom)

Cambios: **paleta** índigo/azul/cian con fondo `#F8FAFC` (con los ajustes de contraste de `design-system.md`), **tipografía** Inter,
**estructura** clásica de producto (barra lateral clara y plegable, barra superior con migas, búsqueda, ayuda, tema, notificaciones y
perfil), **movimiento** sutil de 150–250 ms (se eliminaron el parallax, la inclinación de tarjetas y las hojas flotantes dentro de la
app), páginas nuevas (Mis clases, Tareas, Calificaciones, Anuncios, Recursos, Notificaciones, Ayuda), **paneles por rol**, **rol de
administrador** con tablas de datos, **calendario** mes/semana/día, **mensajes** en tres columnas con «Visto», **tareas** con rúbrica,
formato y entregas tardías, y un diálogo de confirmación propio en lugar de `window.confirm`.

| Comprobación | Resultado |
|---|---|
| axe-core (WCAG 2.0/2.1/2.2 A y AA + buenas prácticas): landing, acceso y las pantallas y estados interactivos de profesor, alumno y administrador (menú de fila, diálogos, formularios con errores, rúbrica…), en claro, oscuro y alto contraste | **0 incumplimientos en 144 pantallas/estados** |
| Reflujo a 320 px, tamaño de objetivos ≥ 24 px, foco visible, espaciado de texto ampliado, zoom 200 % y colores forzados (profesor y alumno); reflujo y objetivos también en las pantallas de administración | Correcto |
| Pruebas de extremo a extremo (Chromium, datos limpios): funcional 19 · nuevas funciones (foto, chat con imágenes, carpetas, propuestas) 42 · portadas y biblioteca 32 · administración 20 · calendario 11 · mensajes 14 · tareas con rúbrica 11 · estructura (barra lateral, menús, cajón móvil, tablet, tema, movimiento reducido) 26 | **175 comprobaciones, sin errores de consola ni respuestas 5xx** |
| Pruebas del backend (`./mvnw test`) | 29 correctas (administración y escalada de privilegios, panel, rúbricas y entregas tardías, lectura de mensajes, administrador inicial, y las anteriores) |
| Movimiento reducido | Cero animaciones en curso |

Problemas hallados al verificar y corregidos (no se detectaron al escribir el código):

- **Seguridad:** el registro aceptaba el rol desde el cliente; al añadir `ADMIN` cualquiera podía registrarse como administrador. Ahora se rechaza (403) y hay una prueba.
- Menú de fila: la primera opción intentaba recibir el foco mientras el menú aún estaba oculto (calculando su posición), por lo que Esc y las flechas no funcionaban.
- Texto ilegible en el panel izquierdo de la pantalla de acceso (en tema claro, usaba tokens de la barra lateral, ahora oscuros): se crearon tokens propios `--stage-*`.
- Desbordamiento horizontal de la página en tablas con scroll: los textos `sr-only` (`position: absolute`) escapaban del contenedor porque este no era `position: relative`.
- «Etiqueta en el nombre» (enlace de la marca), orden de encabezados (tarjetas de clase, formulario de tarea), menú en portal fuera de cualquier landmark, y contraste en oscuro (botón de peligro y texto tenue sobre fila seleccionada).
- Objetivos táctiles por debajo de 24 px (migas de pan, enlaces de fila y de panel, etiquetas, casillas, cabeceras ordenables, eventos del calendario) y desbordamiento a 320 px en Anuncios y Ayuda.
- El cajón móvil no se cerraba con Esc; las migas de pan se recortaban a unos pocos caracteres; los pies de las tarjetas de Explorar quedaban desalineados.
- Una comprobación mía tenía un aserto que nunca podía fallar (`|| true`); se corrigió.

Scripts de la verificación anterior retirados: los de diseño, estructura animada y movimiento de la iteración 4 probaban el raíl de espacios, el redimensionado de la barra lateral, el parallax y la inclinación de tarjetas, que ya no existen. Se sustituyeron por la prueba de estructura nueva.

Límites: no se han hecho pruebas con lectores de pantalla reales, Safari, Firefox ni móviles reales; no se declara conformidad WCAG
(axe detecta solo una parte de los problemas posibles); no se ha medido el rendimiento de GPU/batería; y **no se repitió Lighthouse** sobre la landing tras
cambiar sus tokens (axe sí cubre la landing y el acceso en los tres temas). Las capturas de revisión se hicieron con datos de demostración.
