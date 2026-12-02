<div align="center">

# KlassRoom

**La clase, a la velocidad del pensamiento.**

LMS de nueva generación · Web + app de escritorio nativa (Windows)

</div>

KlassRoom combina la velocidad del software moderno, una interfaz premium estilo "Command Center" y herramientas
pedagógicas avanzadas, sin la complejidad de configuración de Moodle ni las limitaciones de Google Classroom.

## Qué incluye hoy

| Funcionalidad | Estado |
|---|---|
| Registro / login con JWT, roles **profesor** y **alumno** | ✅ |
| Cursos con código de acceso para que los alumnos se unan | ✅ |
| **Rutas de aprendizaje adaptativas**: las competencias se desbloquean al dominar la anterior; las tareas bloqueadas no se pueden entregar (lo valida el backend) | ✅ |
| Tareas, entregas, corrección con nota y feedback | ✅ |
| **Chat en tiempo real** por curso (STOMP sobre WebSocket, autenticado y autorizado por curso) | ✅ |
| **Alumnos en riesgo**: indicador explicable (ver más abajo) | ✅ heurística; ML pendiente |
| Paleta de comandos `Ctrl/Cmd + K` | ✅ |
| App de escritorio con Tauri | ⚠️ configurada, **no compilada ni probada** todavía (ver [Escritorio](#app-de-escritorio-tauri)) |

### Sobre la analítica de riesgo

Es una **heurística transparente, no machine learning**. Combina tareas vencidas sin entregar (45 %), déficit de nota
frente al 70 % (40 %) e inactividad de hasta 14 días (15 %), y muestra los motivos concretos al profesor. Las tareas
bloqueadas para el alumno no cuentan como "sin entregar". Está aislada en `RiskService` para poder sustituirla por un
modelo entrenado con el mismo contrato de salida.

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Java 21 · Spring Boot 3.3 · Spring Security (JWT) · Spring Data JPA · WebSocket/STOMP |
| Frontend | React 18 · Vite · TypeScript · React Router · `@stomp/stompjs` |
| Escritorio | Tauri 2 (Rust) |
| Base de datos | H2 en memoria (dev, por defecto) · PostgreSQL (prod) |

## Estructura

```
klassroom/
├── backend/                       # API REST + WebSocket (Spring Boot)
│   └── src/main/java/com/klassroom/
│       ├── config/                # Seguridad, CORS, WebSocket, datos de demo
│       ├── security/              # JWT, usuario actual
│       ├── domain/                # Entidades JPA
│       ├── repo/                  # Repositorios Spring Data
│       ├── service/               # PathService, RiskService, ChatService, CourseAccess
│       ├── web/                   # Controladores REST + DTOs
│       └── ws/                    # Chat STOMP + interceptor de autenticación
├── frontend/                      # SPA React + Vite + TS
│   ├── src/{components,pages,lib,styles}
│   └── src-tauri/                 # Contenedor de escritorio (Tauri)
├── docs/                          # Pitch, resumen ejecutivo, visión, arquitectura, API
├── docker-compose.yml             # PostgreSQL para probar el perfil prod
└── .github/workflows/ci.yml       # Tests del backend + build del frontend
```

## Arranque local

Requisitos: **JDK 21** y **Node.js 20+**. No hace falta instalar Maven (se usa el wrapper) ni una base de datos.

```bash
# 1. Backend → http://localhost:8080  (perfil dev: H2 + datos de demo)
cd backend
./mvnw spring-boot:run
```

```bash
# 2. Frontend → http://localhost:5173  (Vite hace proxy de /api y /ws al backend)
cd frontend
npm install
npm run dev
```

### Cuentas de demo (solo perfil `dev`)

| Rol | Email | Contraseña |
|---|---|---|
| Profesor | `profe@klassroom.dev` | `klassroom123` |
| Alumna (va muy bien) | `ana@klassroom.dev` | `klassroom123` |
| Alumna (irregular) | `marta@klassroom.dev` | `klassroom123` |
| Alumno (en riesgo) | `luis@klassroom.dev` | `klassroom123` |

El curso de demo tiene el código `MATH3A`. Abre dos navegadores (profesor y alumno) para ver el chat en tiempo real.

## Tests

```bash
cd backend && ./mvnw test      # 11 tests: ruta adaptativa, riesgo, flujo completo de API y chat WebSocket
cd frontend && npm run build   # typecheck + build
```

## App de escritorio (Tauri)

La configuración está en `frontend/src-tauri/`. Requisitos de Windows: Rust estable, WebView2 y Microsoft C++ Build Tools
([guía oficial](https://tauri.app/start/prerequisites/)).

```bash
cd frontend
npm run tauri dev       # ventana nativa con hot reload (backend en :8080)
npm run tauri build     # instalador .msi / .exe
```

> **Estado:** el scaffold de Tauri se escribió pero **no se ha podido compilar** en el entorno donde se desarrolló
> (Linux sin WebKitGTK). La UI web sí está probada de extremo a extremo. Para el binario de producción define antes
> `VITE_API_URL` con la URL absoluta del backend (ver `frontend/.env.example`), porque en la app nativa no hay proxy de Vite.

## Producción

```bash
docker compose up -d                       # PostgreSQL local
export JWT_SECRET="<mínimo 32 caracteres aleatorios>"
export DB_PASSWORD=klassroom
export CORS_ORIGINS="https://tu-dominio.com"
SPRING_PROFILES_ACTIVE=prod ./backend/mvnw -f backend/pom.xml spring-boot:run
```

El perfil `prod` no se ha probado contra PostgreSQL en este entorno. Antes de salir a producción real:

- Sustituir `ddl-auto: update` por migraciones versionadas (Flyway/Liquibase).
- Servir el backend tras HTTPS (el token viaja en una cabecera `Authorization`).
- Revisar el alta de profesores: hoy cualquiera puede registrarse como profesor y solo gestiona sus propios cursos.
- El token JWT se guarda en `localStorage`; valorar cookies `HttpOnly` si se endurece el modelo de amenazas.
- El chat usa el broker simple en memoria: para varias instancias, usar un broker externo (RabbitMQ/Redis).

## Diseño

Estética "Command Center": modo oscuro, bordes finos, glassmorphism y botones con sombra táctil tipo tecla.
Tipografía **Inter** (empaquetada, funciona offline).

| Token | Hex |
|---|---|
| Blood Red | `#8C1C13` |
| Blushed Brick | `#BF4342` |
| Sand Dune | `#E7D7C1` |

## Roadmap

- [ ] Compilar y firmar el instalador de Windows
- [ ] Modelo predictivo de riesgo entrenado con datos reales
- [ ] Adjuntos en entregas, rúbricas y calendario
- [ ] Notificaciones y mensajes directos
- [ ] Migraciones de BD y despliegue (contenedores)

## Documentación

[`docs/`](docs): [pitch](docs/pitch.md) · [resumen ejecutivo](docs/executive-summary.md) ·
[visión (landing)](docs/vision.md) · [arquitectura](docs/architecture.md) · [API](docs/api.md)

## Licencia

Por definir.
