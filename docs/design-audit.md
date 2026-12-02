# Auditoría y rediseño de la interfaz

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
