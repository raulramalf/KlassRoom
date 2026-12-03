# API REST

Todas las rutas (salvo `/api/auth/*`) requieren `Authorization: Bearer <token>`. Errores: `{ "message": "..." }`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | — | Crea cuenta `{name,email,password(≥8),role}` |
| POST | `/api/auth/login` | — | `{email,password}` → `{token,user}` |
| GET | `/api/me` | cualquiera | Usuario actual |
| GET | `/api/courses?archived=false` | cualquiera | Mis cursos (propios o matriculados), activos o archivados |
| POST | `/api/courses` | profesor | Crea curso `{title,description,color?,section?}` |
| PUT | `/api/courses/{id}` | profesor del curso | Edita título, descripción, color y grupo |
| POST | `/api/courses/{id}/archive?value=true` | profesor del curso | Archiva o restaura |
| POST | `/api/courses/join` | alumno | Se une con `{joinCode}` |
| GET | `/api/courses/{id}` | miembro | Detalle (`joinCode` solo para el profesor; `coverVersion` nulo si no hay portada) |
| GET | `/api/courses/{id}/path` | miembro | Ruta con estado por alumno (`MASTERED`/`IN_PROGRESS`/`UNLOCKED`/`LOCKED`) |
| POST | `/api/courses/{id}/competencies` | profesor del curso | Añade competencia `{title,description,masteryThreshold}` |
| GET | `/api/courses/{id}/assignments` | miembro | Tareas (alumno: con su entrega y `locked`) |
| POST | `/api/courses/{id}/assignments` | profesor del curso | Crea tarea `{title,description,dueDate,maxPoints,competencyId}` |
| POST | `/api/assignments/{id}/submissions` | alumno | Entrega o actualiza (403 si está bloqueada, 409 si ya está calificada) |
| GET | `/api/assignments/{id}/submissions` | profesor del curso | Entregas |
| PUT | `/api/submissions/{id}/grade` | profesor del curso | Califica `{grade,feedback}` |
| GET | `/api/courses/{id}/analytics/risk` | profesor del curso | Riesgo por alumno, de mayor a menor |
| GET | `/api/courses/{id}/messages` | miembro | Últimos 100 mensajes |
| GET | `/api/courses/{id}/stream` | miembro | Tablón: publicaciones con comentarios (últimas 50) |
| POST | `/api/courses/{id}/stream` | profesor del curso | Publica `{type: ANNOUNCEMENT\|MATERIAL,title?,content,linkUrl?}` (enlaces solo http/https) |
| DELETE | `/api/posts/{id}` | profesor del curso | Borra publicación y comentarios |
| POST | `/api/posts/{id}/comments` | miembro | Comenta `{content}` |
| DELETE | `/api/comments/{id}` | autor o profesor | Borra comentario |
| GET | `/api/courses/{id}/people` | miembro | Profesor y alumnos |
| DELETE | `/api/courses/{id}/students/{studentId}` | profesor del curso | Quita a un alumno |
| DELETE | `/api/courses/{id}/membership` | alumno | Abandona el curso |
| GET | `/api/courses/{id}/gradebook` | profesor del curso | Libro de calificaciones (alumnos × tareas, medias) |
| GET | `/api/courses/{id}/my-grades` | alumno | Mis notas y media |
| GET | `/api/courses/{id}/attendance?date=YYYY-MM-DD` | profesor del curso | Hoja de asistencia del día |
| PUT | `/api/courses/{id}/attendance` | profesor del curso | Guarda `{date,entries:[{studentId,status,note}]}` (no admite fechas futuras) |
| GET | `/api/courses/{id}/attendance/summary` | profesor del curso | Resumen por alumno |
| GET | `/api/courses/{id}/my-attendance` | alumno | Mi asistencia |
| GET | `/api/calendar?from=&to=` | cualquiera | Entregas y eventos de mis cursos (máx. 400 días) |
| POST | `/api/courses/{id}/events` | profesor del curso | Crea evento `{title,description,startsAt,endsAt?,kind}` |
| DELETE | `/api/events/{id}` | profesor del curso | Borra evento |
| GET | `/api/todo` | cualquiera | Alumno: por entregar. Profesor: por calificar |
| GET | `/api/notifications` | cualquiera | `{unread, items}` (últimas 50) |
| POST | `/api/notifications/read-all` · `/{id}/read` | cualquiera | Marca como leídas |
| POST | `/api/courses/{id}/files` | miembro | Sube un archivo (multipart `file`, máx. 10 MB, lista blanca de tipos). Queda pendiente hasta enlazarlo con `attachmentIds` |
| GET | `/api/files/{id}` | miembro | Descarga (`attachment`, `nosniff`). Las entregas solo las ven su autor y el profesor |
| DELETE | `/api/files/{id}` | dueño (pendiente) o profesor | Borra el archivo |
| PUT | `/api/messages/{id}` | autor | Edita un mensaje del chat |
| DELETE | `/api/messages/{id}` | autor o profesor | Borrado lógico |
| POST | `/api/messages/{id}/reactions` | miembro | Alterna una reacción `{emoji}` (lista cerrada de 8) |
| GET | `/api/courses/{id}/online` | miembro | Ids de miembros conectados |
| GET | `/api/dm/conversations` · `/api/dm/unread` | cualquiera | Conversaciones y no leídos |
| GET/POST | `/api/dm/{userId}` | profesor ↔ alumno con curso en común | Hilo (marca leído) / enviar |
| GET | `/api/search?q=` | cualquiera | Cursos, publicaciones, tareas y personas de mis cursos (mín. 2 caracteres) |
| GET | `/api/courses/{id}/meeting` | miembro | `{url, provider: "Google Meet", createUrl}` (url nula si no hay enlace) |
| PUT | `/api/courses/{id}/meeting` | profesor del curso | Guarda el enlace de Meet `{url}`; solo `https://meet.google.com/abc-defg-hij` o `/lookup/…`; se normaliza |
| DELETE | `/api/courses/{id}/meeting` | profesor del curso | Quita el enlace |
| GET | `/api/overview` | cualquiera | Resumen por curso: medias, asistencia, riesgo, por calificar / pendientes, próxima entrega |
| POST | `/api/courses/{id}/meeting/announce` | profesor del curso | Avisa a los alumnos (409 si no hay enlace guardado) |
| POST | `/api/courses/{id}/students/import` | profesor del curso | Añade alumnos que ya tienen cuenta `{emails}` |
| PUT | `/api/me` · `/api/me/password` | cualquiera | Cambia nombre / contraseña |
| GET | `/api/courses/{id}/cover` | miembro | Imagen de portada (inline, `nosniff`, caché privada de un día; la URL del cliente lleva `?v=<coverVersion>`). 404 si no hay |
| POST | `/api/courses/{id}/cover` | profesor del curso | Sube la portada (multipart `file`; PNG/JPG/GIF/WebP, hasta 5 MB; **se comprueban los primeros bytes**, no solo la extensión; SVG rechazado). Devuelve `{coverVersion}` |
| DELETE | `/api/courses/{id}/cover` | profesor del curso | Quita la portada |
| GET | `/api/courses/{id}/library` | miembro | Biblioteca de archivos del curso (más recientes primero) |
| POST | `/api/courses/{id}/library` | profesor del curso | Sube un archivo a la biblioteca (multipart `file`, mismos tipos y 10 MB que los adjuntos; máx. 300 por curso). Avisa al alumnado |

## WebSocket (STOMP)
- Endpoint: `/ws` · `CONNECT` con cabecera `Authorization: Bearer <token>`.
- Suscribirse: `/topic/courses/{id}/chat` (eventos `{type: CREATED|UPDATED, message}`), `/topic/courses/{id}/typing` y `/topic/users/{miId}/dm` (solo el propio buzón).
- Enviar: `/app/courses/{id}/chat` con `{ "content": "...", "replyToId": null }` · `/app/courses/{id}/typing`.
