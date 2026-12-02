# Arquitectura

```
┌────────────────────┐   HTTPS / WSS   ┌──────────────────────────────┐
│ React + Vite (SPA) │ ◄─────────────► │ Spring Boot                  │
│  navegador o Tauri │  REST + STOMP   │  Security(JWT) · JPA · STOMP │
└────────────────────┘                 └──────────────┬───────────────┘
                                                      │ JPA
                                           H2 (dev) / PostgreSQL (prod)
```

## Decisiones clave
- **Autenticación:** JWT firmado (HS256) en cabecera `Authorization`; API sin estado. El secreto es obligatorio (≥ 32 caracteres) y la app no arranca sin él.
- **Autorización centralizada:** `CourseAccess` decide si un usuario es profesor o miembro de un curso. Quien no pertenece recibe 404 (no se revela que el curso existe).
- **Ruta adaptativa:** `PathService.compute` es una función pura. Una competencia pasa a *dominada* si la media (% de la nota sobre los puntos máximos) de sus tareas calificadas ≥ umbral. La siguiente se desbloquea solo si todas las anteriores están dominadas. El backend rechaza entregas a tareas bloqueadas. Una competencia sin tareas calificadas no se considera dominada y bloquea las siguientes.
- **Riesgo:** `RiskService.compute` es una función pura con una fórmula explicable (ver README). Contrato estable para sustituirla por un modelo.
- **Tiempo real:** STOMP sobre WebSocket. El handshake es público; el `CONNECT` exige JWT válido y cada `SUBSCRIBE` comprueba pertenencia al curso (`StompAuthInterceptor`). Los mensajes se persisten y se difunden a `/topic/courses/{id}/chat`.
- **Escritorio:** Tauri envuelve la misma SPA; la CSP permite hablar con el backend configurado.

## Modelo de datos
`User` · `Course` · `Enrollment` · `Competency` (orden + umbral) · `Assignment` (opcionalmente ligada a una competencia) · `Submission` (única por tarea y alumno) · `ChatMessage`.

## Limitaciones conocidas
Broker de chat en memoria (una sola instancia), esquema gestionado por Hibernate sin migraciones, sin adjuntos ni paginación de listados.
