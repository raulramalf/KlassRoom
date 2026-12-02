# API REST

Todas las rutas (salvo `/api/auth/*`) requieren `Authorization: Bearer <token>`. Errores: `{ "message": "..." }`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | — | Crea cuenta `{name,email,password(≥8),role}` |
| POST | `/api/auth/login` | — | `{email,password}` → `{token,user}` |
| GET | `/api/me` | cualquiera | Usuario actual |
| GET | `/api/courses` | cualquiera | Mis cursos (propios o matriculados) |
| POST | `/api/courses` | profesor | Crea curso `{title,description}` |
| POST | `/api/courses/join` | alumno | Se une con `{joinCode}` |
| GET | `/api/courses/{id}` | miembro | Detalle (`joinCode` solo para el profesor) |
| GET | `/api/courses/{id}/path` | miembro | Ruta con estado por alumno (`MASTERED`/`IN_PROGRESS`/`UNLOCKED`/`LOCKED`) |
| POST | `/api/courses/{id}/competencies` | profesor del curso | Añade competencia `{title,description,masteryThreshold}` |
| GET | `/api/courses/{id}/assignments` | miembro | Tareas (alumno: con su entrega y `locked`) |
| POST | `/api/courses/{id}/assignments` | profesor del curso | Crea tarea `{title,description,dueDate,maxPoints,competencyId}` |
| POST | `/api/assignments/{id}/submissions` | alumno | Entrega o actualiza (403 si está bloqueada, 409 si ya está calificada) |
| GET | `/api/assignments/{id}/submissions` | profesor del curso | Entregas |
| PUT | `/api/submissions/{id}/grade` | profesor del curso | Califica `{grade,feedback}` |
| GET | `/api/courses/{id}/analytics/risk` | profesor del curso | Riesgo por alumno, de mayor a menor |
| GET | `/api/courses/{id}/messages` | miembro | Últimos 100 mensajes |

## WebSocket (STOMP)
- Endpoint: `/ws` · `CONNECT` con cabecera `Authorization: Bearer <token>`.
- Suscribirse: `/topic/courses/{id}/chat` · Enviar: `/app/courses/{id}/chat` con `{ "content": "..." }`.
