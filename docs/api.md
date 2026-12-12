# API REST

Todas las rutas (salvo `/api/auth/*`) requieren `Authorization: Bearer <token>`. Errores: `{ "message": "..." }`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | — | Crea cuenta `{name,email,password(≥8),role}`. **`ADMIN` se rechaza (403)**; también 403 si el registro está cerrado, si los profesores solo los crea la administración o si el correo no es del dominio permitido (ajustes de la institución) |
| POST | `/api/auth/login` | — | `{email,password}` → `{token,user}`. 403 si la cuenta está desactivada (se comprueba tras la contraseña) |
| GET | `/api/auth/institution` | — | `{name, registrationOpen, teacherSignup, emailDomain}`: la pantalla de acceso se adapta a los ajustes |
| GET | `/api/me` | cualquiera | Usuario actual |
| GET | `/api/courses?archived=false` | cualquiera | Mis cursos (propios o matriculados), activos o archivados |
| POST | `/api/courses` | profesor | Crea curso `{title,description,color?,section?}` |
| PUT | `/api/courses/{id}` | profesor del curso | Edita título, descripción, color, grupo y `studentUploads` (opcional: si falta, no cambia) |
| POST | `/api/courses/{id}/archive?value=true` | profesor del curso | Archiva o restaura |
| POST | `/api/courses/join` | alumno | Se une con `{joinCode}` |
| GET | `/api/courses/{id}` | miembro | Detalle (`joinCode` solo para el profesor; `coverVersion` nulo si no hay portada; `studentUploads`: si los alumnos pueden proponer archivos) |
| GET | `/api/courses/{id}/path` | miembro | Ruta con estado por alumno (`MASTERED`/`IN_PROGRESS`/`UNLOCKED`/`LOCKED`) |
| POST | `/api/courses/{id}/competencies` | profesor del curso | Añade competencia `{title,description,masteryThreshold}` |
| GET | `/api/courses/{id}/assignments` | miembro | Tareas (alumno: con su entrega y `locked`) |
| POST | `/api/courses/{id}/assignments` | profesor del curso | Crea tarea `{title,description,dueDate,maxPoints?,competencyId?,attachmentIds?,allowLate?,rubric?}`. `rubric`: hasta 10 criterios `{title,points}`; sus puntos son los de la tarea (si se indica `maxPoints`, debe coincidir: 400). `allowLate` (por defecto `true`). La tarea devuelve `allowLate` y `rubric` |
| POST | `/api/assignments/{id}/submissions` | alumno | Entrega o actualiza (403 si está bloqueada, 409 si ya está calificada o si venció el plazo y la tarea no admite entregas tardías) |
| GET | `/api/assignments/{id}/submissions` | profesor del curso | Entregas |
| PUT | `/api/submissions/{id}/grade` | profesor del curso | Califica `{grade?,feedback,rubricScores?}`. Con rúbrica: `rubricScores` (un valor por criterio, sin superar el máximo de cada uno) y la nota es su **suma** (calculada en el servidor); sin rúbrica: `grade` (≤ puntos de la tarea). La entrega devuelve `rubricScores` |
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
| GET/POST | `/api/dm/{userId}` | profesor ↔ alumno con curso en común | Hilo (marca leído) / enviar. Cada mensaje lleva `readAt` (cuándo lo abrió el destinatario; nulo si aún no): confirmación de lectura |
| GET | `/api/search?q=` | cualquiera | Cursos, publicaciones, tareas y personas de mis cursos (mín. 2 caracteres) |
| GET | `/api/courses/{id}/meeting` | miembro | `{url, provider: "Google Meet", createUrl}` (url nula si no hay enlace) |
| PUT | `/api/courses/{id}/meeting` | profesor del curso | Guarda el enlace de Meet `{url}`; solo `https://meet.google.com/abc-defg-hij` o `/lookup/…`; se normaliza |
| DELETE | `/api/courses/{id}/meeting` | profesor del curso | Quita el enlace |
| GET | `/api/overview` | cualquiera | Resumen por curso: medias, asistencia, riesgo, por calificar / pendientes, próxima entrega |
| GET | `/api/dashboard` | cualquiera | Datos agregados del panel: `stats` (alumnos, próximas entregas, completadas), `recentSubmissions` (profesor), `recentGrades` (alumno), `announcements` y `activity` (publicaciones, comentarios, entregas o notas y chat; las 12 más recientes). Vacío si no se pertenece a ninguna clase |
| POST | `/api/courses/{id}/meeting/announce` | profesor del curso | Avisa a los alumnos (409 si no hay enlace guardado) |
| POST | `/api/courses/{id}/students/import` | profesor del curso | Añade alumnos que ya tienen cuenta `{emails}` |
| PUT | `/api/me` · `/api/me/password` | cualquiera | Cambia nombre / contraseña |
| GET | `/api/courses/{id}/cover` | miembro | Imagen de portada (inline, `nosniff`, caché privada de un día; la URL del cliente lleva `?v=<coverVersion>`). 404 si no hay |
| POST | `/api/courses/{id}/cover` | profesor del curso | Sube la portada (multipart `file`; PNG/JPG/GIF/WebP, hasta 5 MB; **se comprueban los primeros bytes**, no solo la extensión; SVG rechazado). Devuelve `{coverVersion}` |
| DELETE | `/api/courses/{id}/cover` | profesor del curso | Quita la portada |
| GET | `/api/courses/{id}/library` | miembro | Archivos de la biblioteca, más recientes primero: los **aprobados** y los propios pendientes (el profesor ve todos). Cada uno trae `folderId` (nulo = raíz) y `approved` |
| POST | `/api/courses/{id}/library?folderId=` | miembro | Sube un archivo (multipart `file`; mismos tipos y 10 MB que los adjuntos; máx. 300 por curso). **Profesor:** queda publicado y se avisa al alumnado. **Alumno:** solo si el curso lo permite (`studentUploads`); queda *pendiente de aprobar* (máx. 10 a la vez) y se avisa al profesor |
| POST | `/api/files/{id}/approve` | profesor del curso | Aprueba una propuesta de alumno: pasa a verla todo el curso y se avisa al alumnado y a su autor. Rechazarla = `DELETE /api/files/{id}` (se avisa al autor) |
| PUT | `/api/files/{id}/folder` | profesor del curso | Mueve un archivo de la biblioteca `{folderId}` (nulo = raíz) |
| GET | `/api/courses/{id}/library/folders` | miembro | Carpetas `[{id,parentId,name}]` |
| POST | `/api/courses/{id}/library/folders` | profesor del curso | Crea carpeta `{name,parentId?}`: hasta 3 niveles y 100 por curso; nombre único (sin distinguir mayúsculas) dentro de su carpeta madre; sin `/` ni `\` |
| PUT | `/api/library/folders/{id}` | profesor del curso | Renombra `{name}` |
| DELETE | `/api/library/folders/{id}` | profesor del curso | Borra una carpeta **vacía** (409 si tiene archivos o subcarpetas) |
| POST | `/api/me/avatar` | cualquiera | Foto de perfil (multipart `file`; PNG/JPG/GIF/WebP, hasta 2 MB, firma comprobada). El cliente la recorta a 256×256. Devuelve `{avatarVersion}` |
| DELETE | `/api/me/avatar` | cualquiera | Quita la foto de perfil |
| GET | `/api/avatars` | cualquiera | `{idUsuario: versión}` de las personas **con foto que puedo ver** (yo, mi profesorado o alumnado y mis compañeros de curso) |
| GET | `/api/users/{id}/avatar` | yo o quien comparta curso conmigo | Imagen en línea, `nosniff`, caché privada de un día (la URL del cliente lleva `?v=`). 404 si no hay foto o no se puede ver |

## Administración (solo rol `ADMIN`; 403 para el resto, 401 sin sesión)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/admin/stats` | Alumnos, profesores, administradores, cuentas desactivadas, usuarios activos (7 y 30 días), clases y archivadas |
| GET | `/api/admin/analytics` | Actividad de los últimos 14 días (publicaciones, comentarios, entregas, mensajes de clase), usuarios por rol, clases con más alumnos, entregas y calificadas, nota media y alumnos por clase |
| GET | `/api/admin/users?q=&role=&status=active\|inactive&sort=&dir=&page=&size=` | Página `{items,page,size,total,totalPages}`; `sort`: `name,email,role,status,created,seen` (cualquier otro valor se ignora); tamaño de página 1–100; la búsqueda escapa los comodines |
| POST | `/api/admin/users` | Crea una cuenta `{name,email,password(≥8),role}` (también con el registro cerrado) |
| PUT | `/api/admin/users/{id}/role` | `{role}`. 409 si es uno mismo, si es un profesor con clases o un alumno inscrito |
| PUT | `/api/admin/users/{id}/status` | `{active}`. 409 si es uno mismo. La desactivación es inmediata: los tokens ya emitidos dejan de valer (HTTP y WebSocket) |
| POST | `/api/admin/users/bulk` | `{ids,action: ACTIVATE\|DEACTIVATE}` (máx. 200) → `{updated,skipped}`; la propia cuenta se omite siempre |
| GET | `/api/admin/courses?q=&status=active\|archived&sort=&dir=&page=&size=` | Clases con profesor y nº de alumnos; `sort`: `title,teacher,created,status` |
| PUT | `/api/admin/courses/{id}/archived` | `{archived}` |
| GET | `/api/admin/audit?page=&size=` | Registro de acciones administrativas, de más reciente a más antigua |
| GET/PUT | `/api/admin/settings` | `{institutionName, allowRegistration, allowTeacherSignup, allowedEmailDomain}`; el dominio se valida y se normaliza |

Toda acción administrativa que cambia algo queda en el registro (quién, qué y sobre qué). No hay borrado de usuarios: se desactivan.
La validación del token consulta la base de datos en cada petición (`SessionGuard`), así que el rol y el estado vigentes son los de la base.
El primer administrador se crea con `ADMIN_EMAIL` y `ADMIN_PASSWORD` (≥ 12 caracteres) al arrancar; no existe contraseña por defecto
(en el perfil `dev` el administrador de demo es `admin@klassroom.dev`).

## WebSocket (STOMP)
- Endpoint: `/ws` · `CONNECT` con cabecera `Authorization: Bearer <token>`.
- Suscribirse: `/topic/courses/{id}/chat` (eventos `{type: CREATED|UPDATED, message}`), `/topic/courses/{id}/typing` y `/topic/users/{miId}/dm` (solo el propio buzón).
- Enviar: `/app/courses/{id}/chat` con `{ "content": "...", "replyToId": null, "attachmentIds": [] }` (el texto puede ir vacío si hay adjuntos: se suben antes con `POST /api/courses/{id}/files`; máx. 4 por mensaje; los mensajes traen `attachments`; borrar el mensaje elimina sus archivos) · `/app/courses/{id}/typing`.
